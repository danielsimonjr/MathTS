# innerProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
innerProduct(a: unknown, b: unknown): number | unknown[]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Multi-axis inner product over the last axes of two arrays.

## Details

- `innerProduct(a, b)` sums the products over the matching last axes: vectors give a scalar, a scalar operand scales the other, and arrays of any rank contract their last axis pairwise, so a `(I, K)·(K, L)` pair returns the matrix of row-dot-row products with shape `I × L`.
- The last axes must agree in length; otherwise the call throws.

## Options

- None.

## Examples

### Basic Examples

```ts
innerProduct([1, 2, 3], [4, 5, 6]); // => 32
```

### Scope

```ts
innerProduct(
  [
    [1, 0],
    [0, 2],
  ],
  [
    [3, 4],
    [5, 6],
  ]
); // => [[3, 5], [8, 12]]
```

## See Also

[`dot`](../../../arithmetic/arith-dispatch/a-l/dot.md) contracts differently (`functions` package), and [`ArrayDot`](../a-b/ArrayDot.md) contracts configurable axes.
