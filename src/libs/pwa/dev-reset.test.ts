import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEV_SW_RESET_SCRIPT, resetDevServiceWorker } from './dev-reset';

interface Registration {
  unregister: ReturnType<typeof vi.fn>;
}

function installBrowser(options: { controller: boolean; names?: string[] }) {
  const registrations: Registration[] = [{ unregister: vi.fn(() => Promise.resolve(true)) }];
  const deleted: string[] = [];
  const storage = new Map<string, string>();
  const reload = vi.fn();

  vi.stubGlobal('navigator', {
    serviceWorker: {
      controller: options.controller ? {} : null,
      getRegistrations: () => Promise.resolve(registrations),
    },
  });
  vi.stubGlobal('caches', {
    delete: (name: string) => {
      deleted.push(name);
      return Promise.resolve(true);
    },
    keys: () => Promise.resolve(options.names ?? ['pwa-static-dev', 'other-app']),
  });
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    removeItem: (key: string) => {
      storage.delete(key);
    },
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
  });
  vi.stubGlobal('location', { reload });

  return { deleted, registrations, reload, storage };
}

describe('resetDevServiceWorker', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does nothing when the browser has no service workers', async () => {
    vi.stubGlobal('navigator', {});
    await expect(resetDevServiceWorker()).resolves.toBeUndefined();
  });

  it('unregisters a controlling worker, drops only our caches, and reloads once', async () => {
    const browser = installBrowser({ controller: true });

    await resetDevServiceWorker();

    expect(browser.registrations[0]?.unregister).toHaveBeenCalledOnce();
    expect(browser.deleted).toEqual(['pwa-static-dev']);
    expect(browser.reload).toHaveBeenCalledOnce();
    expect(browser.storage.get('pwa-dev-reset')).toBe('1');

    browser.reload.mockClear();
    await resetDevServiceWorker();
    expect(browser.reload).not.toHaveBeenCalled();
    expect(browser.registrations[0]?.unregister).toHaveBeenCalledOnce();
  });

  it('clears a leftover registration without reloading when nothing is in control', async () => {
    const browser = installBrowser({ controller: false });

    await resetDevServiceWorker();

    expect(browser.registrations[0]?.unregister).toHaveBeenCalledOnce();
    expect(browser.deleted).toEqual(['pwa-static-dev']);
    expect(browser.reload).not.toHaveBeenCalled();
    expect(browser.storage.has('pwa-dev-reset')).toBe(false);
  });

  it('clears the reload flag when unregister fails so the next load can retry', async () => {
    const browser = installBrowser({ controller: true });
    browser.registrations[0]?.unregister.mockRejectedValueOnce(new Error('nope'));

    await resetDevServiceWorker();

    expect(browser.reload).not.toHaveBeenCalled();
    expect(browser.storage.has('pwa-dev-reset')).toBe(false);
  });
});

describe('DEV_SW_RESET_SCRIPT', () => {
  it('is a self-contained document script that unregisters and reloads', () => {
    expect(DEV_SW_RESET_SCRIPT).toContain("'pwa-dev-reset'");
    expect(DEV_SW_RESET_SCRIPT).toContain("'pwa-'");
    expect(DEV_SW_RESET_SCRIPT).toContain('getRegistrations');
    expect(DEV_SW_RESET_SCRIPT).toContain('unregister');
    expect(DEV_SW_RESET_SCRIPT).toContain('caches.delete');
    expect(DEV_SW_RESET_SCRIPT).toContain('location.reload');
    expect(DEV_SW_RESET_SCRIPT).not.toContain('import');
  });
});
