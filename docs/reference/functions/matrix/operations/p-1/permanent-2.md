# permanent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
permanent(A: LinalgMatrixInput): number
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Compute the permanent of a square matrix.

## Details

- `permanent(A)` computes the matrix permanent (the determinant with the sign pattern removed) by Ryser's Gray-code formula in `O(n·2ⁿ)`; the exact routine handles orders up to `24` and throws beyond.

## Options

- None.

## Examples

### Basic Examples

```ts
permanent([
  [1, 2],
  [3, 4],
]); // => 10
```

## See Also

[`Permanent`](Permanent.md) is the capitalized spelling, and [`det`](../../../functions/factories/d-h/det.md) in the bridge category carries the sign pattern.
