export function posthogAssetsHost(host: string): string {
  return host.replace('.i.posthog.com', '-assets.i.posthog.com');
}

export function posthogUiHost(host: string): string {
  return host.replace('.i.posthog.com', '.posthog.com');
}

export function analyticsUrl(origin: string, pathname: string): string {
  return `${origin}${pathname.split(/[?#]/u)[0]}`;
}
