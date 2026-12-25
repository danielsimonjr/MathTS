# isNonThreadable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/part-specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/part-specs.ts)

**Surfaces:** functions export

**Usage**

```ts
isNonThreadable(value: unknown): value is NonThreadableValue
```

**See Also:** [`NonThreadable`](../m-n/NonThreadable.md) · [`Span`](../s-1/Span.md) · [`vec`](../v-w/vec.md) · [`vhlookup`](../v-w/vhlookup.md)
<!-- END GENERATED -->

Test whether a value is a `NonThreadable` wrapper.

## Details

- `isNonThreadable(value)` returns `true` for the frozen `{ kind: 'NonThreadable', value }` wrappers that protect a value from list threading in a function call.

## Options

- None.

## Examples

### Basic Examples

```ts
isNonThreadable(NonThreadable([1, 2])); // => true
```

## See Also

[`NonThreadable`](../m-n/NonThreadable.md) builds the wrapper.
