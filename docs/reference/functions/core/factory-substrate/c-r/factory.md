# factory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/factory-substrate/runtime/factory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/factory-substrate/runtime/factory.ts)

**Surfaces:** package root

**Usage**

```ts
factory<TDeps extends Record<string, unknown> = Record<string, unknown>, TResult = unknown>(name: string, dependencies: readonly DependencyName[], create: CreateFunction<TDeps, TResult>, meta?: FactoryMeta): FactoryFunction<TResult>
factory<TDeps extends object = Record<string, unknown>, TResult = unknown>(name: string, dependencies: readonly DependencyName[], create: CreateFunction<TDeps, TResult>, meta?: FactoryMeta): FactoryFunction<TResult>
```

<!-- END GENERATED -->
