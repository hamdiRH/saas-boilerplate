import { createElement, lazy, Suspense } from 'react';
import type { ComponentType, ReactNode } from 'react';

export default function dynamic<Props extends object>(loader: () => Promise<ComponentType<Props>>) {
  const LazyComponent = lazy(async () => ({ default: await loader() }));

  return function DynamicComponent(props: Props): ReactNode {
    return createElement(Suspense, { fallback: null }, createElement(LazyComponent, props));
  };
}
