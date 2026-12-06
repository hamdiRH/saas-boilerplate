import { expect, test } from './fixtures';

interface Asset {
  url: string;
  kind: 'js' | 'css' | 'font';
  cacheControl: string;
  contentEncoding: string;
}

const COMPRESSION_THRESHOLD_BYTES = 1024;

function getAssetKind(pathname: string): Asset['kind'] | undefined {
  if (pathname.endsWith('.js')) {
    return 'js';
  }
  if (pathname.endsWith('.css')) {
    return 'css';
  }
  if (pathname.endsWith('.woff2') || pathname.endsWith('.woff')) {
    return 'font';
  }
  return undefined;
}

test('production assets are hashed, immutable, compressed, minified, and source-map free', async ({
  page,
  request,
}) => {
  const assets: Asset[] = [];
  page.on('response', (response) => {
    const url = response.url();
    const { pathname } = new URL(url);
    const kind = getAssetKind(pathname);

    if (kind && pathname.includes('/_next/static/')) {
      const headers = response.headers();
      assets.push({
        url,
        kind,
        cacheControl: headers['cache-control'] ?? '',
        contentEncoding: headers['content-encoding'] ?? '',
      });
    }
  });

  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  expect(assets.length).toBeGreaterThan(3);

  for (const asset of assets) {
    const { url } = asset;
    const { pathname } = new URL(url);
    expect(pathname.split('/').pop(), url).toMatch(/[A-Za-z0-9_-]{8,}\.(?:js|css|woff2?)$/u);
    expect(asset.cacheControl, url).toMatch(/max-age=31536000/u);
    expect(asset.cacheControl, url).toContain('immutable');
  }

  await Promise.all(
    assets
      .filter((entry) => entry.kind !== 'font')
      .map(async (asset) => {
        const { url } = asset;
        const response = await request.get(url);
        expect(response.ok(), url).toBe(true);
        const body = await response.text();
        if (body.length > COMPRESSION_THRESHOLD_BYTES) {
          expect(['gzip', 'br'], `${url} must be compressed`).toContain(asset.contentEncoding);
        }

        expect(body, `${url} must not reference a source map`).not.toMatch(/sourceMappingURL=/u);
        if (body.length > 20_000) {
          expect(body.length / body.split('\n').length, `${url} looks unminified`).toBeGreaterThan(
            150,
          );
        }
      }),
  );
});

test('production HTML is compact, edge-cacheable, and has no development leftovers', async ({
  request,
}) => {
  const response = await request.get('/');
  const html = await response.text();

  expect(response.headers()['cache-control'] ?? '').toMatch(/s-maxage=\d+/u);
  expect(html).not.toMatch(/\n\s{2,}</u);
  expect(html).not.toMatch(/react-refresh|webpack-hmr|__nextjs_original-stack-frame/u);
  expect(html.length).toBeLessThan(120_000);
});

test('production CSS is minified', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="stylesheet"]').first().getAttribute('href');
  if (!href) {
    throw new Error('Production page did not include a stylesheet');
  }

  const response = await request.get(href);
  expect(response.ok()).toBe(true);
  const css = await response.text();
  expect(css.length / css.split('\n').length).toBeGreaterThan(150);
});
