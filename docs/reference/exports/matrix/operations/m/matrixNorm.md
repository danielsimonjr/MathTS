# matrixNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
matrixNorm(x: unknown, options?: MatrixNormOptions): number | unknown[]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Matrix norm of the last two axes, with batching support.

## Details

- `matrixNorm(x, options?)` computes one matrix norm per page of the last two axes: `'fro'` (default) the Frobenius norm, `1`, `Infinity` (and the two negative variants) the induced norms — NumPy `norm(..., 'fro')` semantics.
- `keepdims: true` keeps singleton trailing axes in the output shape.

## Options

- `options.ord` — `'fro'` (default), `1`, `-1`, `Infinity`, `'-inf'`, or `-Infinity`.
- `options.keepdims` — keep `1 × 1` trailing axes when `true`.

## Examples

### Basic Examples

```ts
matrixNorm([
  [3, 0],
  [0, 4],
]); // => 5
```

### Scope

```ts
matrixNorm(
  [
    [3, 0],
    [0, 4],
  ],
  { ord: 1 }
); // => 4
```

## See Also

[`norme`](../n-o/norme.md) is the Frobenius entry and [`normi`](../n-o/normi.md) the induced infinity entry for a single matrix.
