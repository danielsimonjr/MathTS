# bfgs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/bfgs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/bfgs.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bfgs(f: (x: number[]) => number, initial: ScientificVector, opts: BfgsOptions = {}): BfgsResult
```

<!-- END GENERATED -->

BFGS quasi-Newton minimization of a smooth scalar objective.

## Details

- `bfgs(f, x0)` minimizes `f(x)` from the initial vector `x0` with the Broyden-Fletcher-Goldfarb-Shanno quasi-Newton method: the inverse Hessian starts at the identity and every accepted step updates it from the gradient pair.
- `options.grad` supplies an analytic gradient; without it a central-difference gradient with per-coordinate step `max(1, |x_i|) * cbrt(2.220446049250313e-16)` runs.
- `options.bounds` holds per-coordinate `[lo, hi]` box bounds, applied by clipping after each accepted step (a lightweight projected method, not the full active-set method).
- The result `{ x, fval, iterations, converged }` converges when `‖grad‖∞ < tol` (`tol` default `1e-8`, `maxIter` default `500`); each iteration runs a backtracking Armijo line search.

## Examples

### Basic Examples

```ts
const r = bfgs((x) => x[0] * x[0] + 2 * x[1] * x[1], [3, 4]);
r.x; // => [3.461491325691065e-14, 1.1979287311178007e-12]
r.fval; // => 2.8712646818947916e-24
r.iterations; // => 8
r.converged; // => true
```

Box bounds keep the iterates inside:

```ts
bfgs((x) => x[0] * x[0] + x[0] + 5, [-10], { bounds: [[-3, 3]] }).x; // => [-0.5000000000144524]
```

## See Also

[`gradientDescent`](../g-h/gradientDescent.md) is the first-order method, [`broyden1`](broyden1.md) targets nonlinear systems rather than objectives, and [`findMinimum`](../f-1/findMinimum.md) dispatches elementwise minimization.
