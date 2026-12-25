# bsxfun

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/broadcasting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/broadcasting.ts)

**Surfaces:** functions export

**Usage**

```ts
bsxfun<TResult = unknown>(func: (a: unknown, b: unknown) => TResult, a: ArrayManipulationInput, b: ArrayManipulationInput): NestedValues<TResult>
```

**See Also:** [`broadcastArrays`](broadcastArrays.md) · [`broadcastShapes`](broadcastShapes.md) · [`broadcastTo`](broadcastTo.md) · [`copyto`](../c-3/copyto.md)
<!-- END GENERATED -->

Apply a binary elementwise function to two arrays with implicit singleton expansion (MATLAB [`bsxfun`](bsxfun.md)).

## Details

- `func` — Binary function applied elementwise.
- `A`, `B` — Two arrays; right-aligned NumPy broadcasting rules apply across arbitrary dimensions.

## Examples

### Basic Examples

```ts
bsxfun((a, b) => a + b, [1, 2], [[10], [20]]); // => [[11, 12], [21, 22]]
```

## See Also

[`broadcastArrays`](broadcastArrays.md) broadcasts without applying a function.
