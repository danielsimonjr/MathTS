# vectorNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
vectorNorm(x: unknown, options?: VectorNormOptions): number | unknown[]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Vector norm over chosen axes of an N-D array.

## Details

- `vectorNorm(x, options?)` computes the `p`-norm (`options.ord`, default `2`) of the slice along `options.axis` (default: every axis, giving one scalar); other axes keep their shape and `keepdims: true` keeps singleton axes in place.

## Options

- `options.ord` — norm order (default `2`).
- `options.axis` — one axis or a list (default all).
- `options.keepdims` — keep the reduced axes as size `1`.

## Examples

### Basic Examples

```ts
vectorNorm([3, 4]); // => 5
```

### Scope

```ts
vectorNorm(
  [
    [3, 4],
    [0, 5],
  ],
  { axis: 1 }
); // => [5, 5]
```

## See Also

[`vecnorm`](vecnorm.md) is the MATLAB row/column form, and [`matrixNorm`](../m-n/matrixNorm.md) the induced matrix norms.
