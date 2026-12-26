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

Create a dependency-injection factory function.

## Details

- `factory(name, dependencies, create, meta?)` returns a factory function that, called with a dependency scope, picks the requested dependencies with `pickShallow` and passes them to `create`.
- Optional dependency names are written with a `?` prefix (`'?config'`); the notation is stripped before the lookup.
- A missing required dependency throws an `ArgumentsError` with the code `FACTORY_MISSING_DEPENDENCIES` naming the missing dependencies, and each created factory function carries `isFactory`, `fn` (the name), `dependencies` (sorted copy) and `meta` when given.
- `dependencies` given to `factory` are sorted on the created function; the created factories are load-order independent — `sortFactories` sorts a factory list by dependency order.

## Options

- **meta**
  - Default: none.
  - An object attached as the `meta` property. `recreateOnConfigChange: true` recreates the factory on a configuration change, and `lazy: true` marks a factory that should be created only when needed.

## Examples

### Basic Examples

```ts
const make = factory('square', [], () => (x) => x * x);
make.isFactory; // => true
make.fn; // => 'square'
make({})(7); // => 49
```

### The Dependencies Argument

```ts
const needConfig = factory('need', ['config'], () => 1);
needConfig.dependencies; // => ['config']
```

### Properties and Relations

```ts
const withMeta = factory('m', [], () => 1, { lazy: true });
withMeta.meta.lazy; // => true
```

## See Also

[`createFactory`](../../function-registry/c/createFactory.md) builds the registry-record form of the same pattern, and the [function reference](../../../../functions.md) lists the other factory-substrate exports.
