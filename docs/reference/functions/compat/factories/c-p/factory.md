# factory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-compat`](https://www.npmjs.com/package/@danielsimonjr/mathts-compat)

**Source:** [`compat/src/factories/named-symbols.ts`](https://github.com/danielsimonjr/MathTS/blob/main/compat/src/factories/named-symbols.ts)

**Surfaces:** package root

**Usage**

```ts
factory<T, TDeps extends readonly MathJsFunctionName[]>(name: string, dependencies: TDeps, create: (injected: Pick<MathJsInstance, TDeps[number] & keyof import("../in...
factory<TDeps extends Record<string, unknown> = Record<string, unknown>, TResult = unknown>(name: string, dependencies: readonly DependencyName[], create: import("@danielsimonjr/mathts-core/internal...
factory<TDeps extends object = Record<string, unknown>, TResult = unknown>(name: string, dependencies: readonly DependencyName[], create: CreateFunction...
```

<!-- END GENERATED -->

Create a mathjs-style factory function.

## Details

- `factory(name, dependencies, create)` returns a callable factory object with the mathjs metadata: `isFactory: true`, `fn: name` and `dependencies`.
- The factory builds its value when a [`create`](<../../(root)/c/create.md>) instance is asked for `name`; the `create` callback receives a scope that holds the declared dependencies by name, for example `scope.subtract`.
- The proxy projects the factory call: an error the `create` callback raises reaches the caller unwrapped, and a missing dependency raises `Cannot create function "<name>", some dependencies are missing: "<dep>".` when the instance first resolves the name.
- The export is the compat-named re-export of the factory helper (`compatFactory`), so its surface matches mathjs's `factory` helper call for call.

## Examples

```ts
const { create, factory } = compat;
const answer = factory('answer', [], () => 42);
create([answer]).answer; // => 42
```

```ts
const { factory } = compat;
const f = factory('answer', [], () => 42);
f.fn; // => 'answer'
f.dependencies; // => []
f.isFactory; // => true
```

## See Also

[`create`](<../../(root)/c/create.md>) builds the instances that resolve a factory, and [`evaluateWithOptions`](evaluateWithOptions.md) and [`parserWithOptions`](parserWithOptions.md) are the other instance-level entry points.
