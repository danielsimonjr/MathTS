# differentiateJacobian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/differentiation/differentiate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/differentiation/differentiate.ts)

**Surfaces:** functions export

**Usage**

```ts
differentiateJacobian(f: (x: number[]) => readonly number[], x: readonly number[], opts: DifferentiateOptions = {}): DifferentiateMatrixResult
```

**See Also:** [`differentiate`](differentiate.md) · [`differentiateHessian`](differentiateHessian.md) · [`riddersDerivative`](../r-1/riddersDerivative.md)
<!-- END GENERATED -->

Numerical Jacobian of a vector-valued function.

## Details

- `differentiateJacobian(f, x)` differentiates every output of the vector map `f` with respect to every input, producing the Jacobian matrix whose row `i` is the gradient of `f_i`.
- The result `{ df, error, success, nfev }` carries the estimate, the error bound per entry, the convergence flag and the function-call count; `opts` carries the same step and tolerance settings as `differentiate`.

## Examples

### Basic Examples

Jacobian of `f(x) = [x0 x1, x0 + x1]` at `(1, 2)`:

```ts
differentiateJacobian((x) => [x[0] * x[1], x[0] + x[1]], [1, 2]).df; // => [[2, 1], [1, 1]]
```

## See Also

[`differentiateHessian`](differentiateHessian.md) stacks second derivatives, and [`differentiate`](differentiate.md) is the scalar entry point.
