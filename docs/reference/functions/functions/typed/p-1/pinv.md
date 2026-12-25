# pinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pinv(args_0: number): number
pinv(args_0: Complex): Complex
pinv(args_0: BigNumber): BigNumber
pinv(args_0: Fraction): Fraction
pinv(...args: unknown[]): unknown
```

**See Also:** [`cond`](../c-3/cond.md) · [`lowRankApprox`](../l-4/lowRankApprox.md) · [`norm2`](../n-1/norm2.md) · [`normFro`](../n-1/normFro.md) · [`singularValues`](../s-2/singularValues.md)
<!-- END GENERATED -->

Moore-Penrose pseudoinverse by full SVD with `rcond * max(S)` thresholding.

## Details

- `A` — Coordinate or `DenseMatrix` input.
- `options` — `{ rcond }` (default 1e-15); the result is the best least-squares left inverse.

## Examples

### Basic Examples

```ts
pinv([
  [1, 2],
  [3, 4],
  [5, 6],
]); // => [[-1.333333333333334, -0.3333333333333346, 0.666666666666667], [1.0833333333333335, 0.33333333333333426, -0.41666666666666674]]
```

## See Also

[`leftDivide`](../l-2/leftDivide.md) solves full-rank systems directly.
