# createFactory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/function-registry/registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/function-registry/registry.ts)

**Surfaces:** package root

**Usage**

```ts
createFactory<T = TypedFunction>(name: string, dependencies: string[], factory: (deps: FactoryDependencies) => T): FactoryFunction<T>
```

<!-- END GENERATED -->

Create a factory function definition for the function registry.

## Details

- `createFactory(name, dependencies, factory)` returns `{ name, dependencies, factory }` — the record that `FunctionRegistry.register` takes.
- It builds only the record: nothing runs and no dependency is touched until the registry (or a caller) invokes `factory` with a dependency scope.
- The scope passed to `factory` carries the built configuration, the typed-function instance and the already-registered functions, so a factory body can reference its cross-function dependencies by name.

## Examples

### Basic Examples

```ts
const def = createFactory('add', ['typed'], ({ typed }) =>
  typed('add', { 'number, number': (a, b) => a + b })
);
def.name; // => 'add'
def.dependencies; // => ['typed']
const addTwo = def.factory({ typed });
addTwo(2, 3); // => 5
```

## See Also

[`factory`](../../factory-substrate/c-r/factory.md) is the dependency-injection factory creator of the factory-substrate runtime, and the [function reference](../../../../functions.md) lists the registry exports.
