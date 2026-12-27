# cosm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/complex-matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/complex-matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cosm(AInput: NativeMatrixInput<number[][]>): ComplexMatrix
```

**See Also:** [`complexCos`](complexCos.md) · [`complexSin`](complexSin.md) · [`funm`](../f-2/funm.md) · [`sinm`](../s-2/sinm.md)
<!-- END GENERATED -->

Matrix cosine of a real square matrix.

## Details

- `cosm(A)` evaluates `cos(A)` for a square matrix `A` through `funm` with the [`complexCos`](complexCos.md) kernel and its analytic derivatives, so results may be complex for matrices with complex eigenvalues.
- A diagonalizable spectrum with distinct eigenvalues uses the Lagrange-Sylvester formula; repeated eigenvalues use confluent Hermite interpolation with exact derivative data (`f^(k)(λ)`), so the defective branch is machine-precise.

## Examples

### Basic Examples

The skew rotation-generator matrix `[[0, \u03c0/2], [-\u03c0/2, 0]]` has eigenvalues `\u00b1i\u03c0/2`, so its cosine is `cosh(\u03c0/2) I`:

```ts
cosm([
  [0, Math.PI / 2],
  [-Math.PI / 2, 0],
]).re; // => [[2.5091784786580567, 0], [0, 2.5091784786580567]]
```

## See Also

[`sinm`](../s-2/sinm.md) is the sine counterpart, [`funm`](../f-2/funm.md) evaluates arbitrary analytic `f(A)`, and [`sqrtm`](../../factories/s-t/sqrtm.md) is the real-only special case.
