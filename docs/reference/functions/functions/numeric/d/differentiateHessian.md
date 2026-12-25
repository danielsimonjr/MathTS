# differentiateHessian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/differentiation/differentiate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/differentiation/differentiate.ts)

**Surfaces:** functions export

**Usage**

```ts
differentiateHessian(f: (x: number[]) => number, x: readonly number[], opts: DifferentiateOptions = {}): DifferentiateMatrixResult
```

**See Also:** [`differentiate`](differentiate.md) · [`differentiateJacobian`](differentiateJacobian.md) · [`riddersDerivative`](../r-1/riddersDerivative.md)
<!-- END GENERATED -->

Numerical Hessian of a scalar field.

## Details

- `differentiateHessian(f, x)` estimates the matrix of second partial derivatives of the scalar objective `f` at `x`, symmetric by construction of the central stencil.
- The result `{ df, error, success, nfev }` carries the Hessian, per-entry error bounds, convergence and the call count; near-symmetric off-diagonal pairs may differ in the last digits.
- `opts` reuses the step and tolerance knobs of the `differentiate` family.

## Examples

### Basic Examples

Hessian of `x0^2 + x1^2`, the identity plus round-off:

```ts
differentiateHessian((x) => x[0] * x[0] + x[1] * x[1], [1, 2]).df; // => [[2, 0], [0, 2]]
```

## See Also

[`differentiateJacobian`](differentiateJacobian.md) differentiates once, and `quadraticOptimization`-style solvers consume the analytic Hessian directly.
