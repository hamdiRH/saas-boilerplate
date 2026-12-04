const noop = () => Promise.resolve({ data: null, error: null });

const deep: object = new Proxy(noop, {
  get: (_target, property) => (property === 'then' ? undefined : deep),
});

export const authClient = deep;
