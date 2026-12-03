import { createTestDb } from '../utils/test-db';

export const actor = { headers: new Headers() };

export const testDb: { destroy: () => Promise<void> } = { destroy: () => Promise.resolve() };

export const nextHeadersModule = () => ({
  headers: () => Promise.resolve(actor.headers),
  cookies: () =>
    Promise.resolve({
      get: () => null,
      getAll: () => [],
      set: () => null,
      delete: () => null,
      has: () => false,
    }),
});

export const nextNavigationModule = () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  redirect: (target: unknown) => {
    throw new Error(`REDIRECT:${JSON.stringify(target)}`);
  },
});

export const nextIntlServerModule = () => ({
  getLocale: () => Promise.resolve('en'),
  getTranslations: () => Promise.resolve((key: string) => key),
});

export const intlNavigationModule = () => ({
  redirect: (target: unknown) => {
    throw new Error(`REDIRECT:${JSON.stringify(target)}`);
  },
  getPathname: ({ href }: { href: string }) => href,
});

export async function testDbModule() {
  const created = await createTestDb();
  testDb.destroy = created.destroy;
  return { db: created.db };
}
