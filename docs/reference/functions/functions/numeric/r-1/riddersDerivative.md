# riddersDerivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/differentiation/differentiate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/differentiation/differentiate.ts)

**Surfaces:** functions export

**Usage**

```ts
riddersDerivative(f: (x: number) => number, x: number, opts: RiddersDerivativeOptions = {}): RiddersDerivativeResult
```

**See Also:** [`differentiate`](../d/differentiate.md) · [`differentiateHessian`](../d/differentiateHessian.md) · [`differentiateJacobian`](../d/differentiateJacobian.md)
<!-- END GENERATED -->

Numerical derivative with Ridders' error reduction.

## Details

- `riddersDerivative(f, x, opts?)` estimates `f'(x)` by symmetric differences whose step Ridders-tunes toward the least-noisy estimate, reporting `{ value, error, converged, nfev }`.

## Examples

### Basic Examples

The cosine at 1, recovered from `sin`:

```ts
riddersDerivative(Math.sin, 1); // => { value: 0.5403023058681374, error: 1.4232615086484657e-11, converged: true, nfev: 8 }
```

## See Also

[`differentiate`](../d/differentiate.md) is the adaptive Fornberg form, and [`derivativeNumeric`](../d/derivativeNumeric.md) the classical estimate.
