/**
 * A worker registered by `next start` on this origin keeps controlling `next dev`.
 * It cache-firsts `/_next/static`, and Turbopack reuses those URLs, so the page dies
 * with "module factory is not available" before React effects run. The same steps are
 * inlined into the root layout (development HTML only) so they run from the document.
 *
 * Keep `DEV_SW_RESET_SCRIPT` in step with this function.
 */
const RESET_KEY = 'pwa-dev-reset';
const CACHE_PREFIX = 'pwa-';

function readResetPending(): boolean {
  try {
    return globalThis.sessionStorage.getItem(RESET_KEY) === '1';
  } catch {
    return false;
  }
}

function writeResetPending(pending: boolean): void {
  try {
    if (pending) {
      globalThis.sessionStorage.setItem(RESET_KEY, '1');
      return;
    }
    globalThis.sessionStorage.removeItem(RESET_KEY);
  } catch {
    // sessionStorage throws in some private-browsing modes
  }
}

async function dropWorkersAndCaches(): Promise<void> {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((registration) => registration.unregister()));
  if (globalThis.caches === undefined) {
    return;
  }
  const names = await globalThis.caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(CACHE_PREFIX))
      .map((name) => globalThis.caches.delete(name)),
  );
}

/** Unregister every worker and delete our caches. Reloads once if a worker was in control. */
export async function resetDevServiceWorker(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  const hadController = navigator.serviceWorker.controller !== null;
  if (hadController && readResetPending()) {
    return;
  }
  if (hadController) {
    writeResetPending(true);
  }

  try {
    await dropWorkersAndCaches();
  } catch {
    writeResetPending(false);
    return;
  }

  if (!hadController) {
    writeResetPending(false);
    return;
  }

  globalThis.location.reload();
}

/**
 * Parser-time copy of {@link resetDevServiceWorker}. No module scope: the page runs this
 * before the client bundle, which is the bundle a stale worker can break.
 */
export const DEV_SW_RESET_SCRIPT = `(function(){
  var resetKey = 'pwa-dev-reset';
  var cachePrefix = 'pwa-';
  function pending() {
    try { return sessionStorage.getItem(resetKey) === '1'; } catch (e) { return false; }
  }
  function mark(value) {
    try {
      if (value) sessionStorage.setItem(resetKey, '1');
      else sessionStorage.removeItem(resetKey);
    } catch (e) {}
  }
  if (!('serviceWorker' in navigator)) return;
  var hadController = navigator.serviceWorker.controller !== null;
  if (hadController && pending()) return;
  if (hadController) mark(true);
  navigator.serviceWorker.getRegistrations().then(function(registrations) {
    return Promise.all(registrations.map(function(registration) { return registration.unregister(); }));
  }).then(function() {
    if (!('caches' in window)) return;
    return caches.keys().then(function(names) {
      return Promise.all(names.filter(function(name) { return name.indexOf(cachePrefix) === 0; }).map(function(name) { return caches.delete(name); }));
    });
  }).then(function() {
    if (!hadController) { mark(false); return; }
    location.reload();
  }).catch(function() { mark(false); });
})();`;
