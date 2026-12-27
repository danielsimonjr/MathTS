# funm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/complex-matrix-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/complex-matrix-functions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
funm(AInput: NativeMatrixInput<number[][]>, f: ScalarComplexFunction, fDerivs?: ScalarComplexFunction[]): ComplexMatrix
funm(AInput: NativeMatrixInput<number[][]>, f: ScalarRealFunction, fDerivs?: ScalarRealFunction[]): ComplexMatrix
funm(AInput: NativeMatrixInput<number[][]>, f: AnyScalarFunction, fDerivs?: AnyScalarFunction[]): ComplexMatrix
funm(AInput: NativeMatrixInput<number[][]>, f: AnyScalarFunction, fDerivs?: AnyScalarFunction[]): ComplexMatrix
```

**See Also:** [`complexCos`](../c-1/complexCos.md) · [`complexSin`](../c-1/complexSin.md) · [`cosm`](../c-1/cosm.md) · [`sinm`](../s-2/sinm.md)
<!-- END GENERATED -->

Analytic function of a matrix (MATLAB `funm`).

## Details

- `funm(A, f, fDerivs?)` evaluates the scalar analytic function `f` at the square matrix `A`, returning a complex matrix: distinct spectra use the Lagrange-Sylvester interpolation on the eigenvalues, repeated spectra get confluent Hermite interpolation driven by `fDerivs` (or finite differences).
- Complex and negative spectra work, since the result is allowed complex — the restriction of `sqrtm` and `matrixLogm` does not apply.
- A function genuinely singular at a repeated eigenvalue (sqrt or log at 0) throws instead of returning `NaN`.

## Examples

### Basic Examples

The cosine of a diagonal matrix applies entrywise:

```ts
funm(
  [
    [2, 0],
    [0, 3],
  ],
  Math.cos
).re; // => [[-0.4161468365471424, 0], [0, -0.9899924966004454]]
```

## See Also

[`cosm`](../c-1/cosm.md) and [`sinm`](../s-2/sinm.md) wire this with the trig kernels, and [`sqrtm`](../../factories/s-t/sqrtm.md) handles the principal real branch.
