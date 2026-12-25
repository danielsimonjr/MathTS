# geometricOptimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/transformed-programs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/transformed-programs.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricOptimization(objective: readonly Monomial[], constraints: readonly GeometricConstraint[] = [], opts: ConicSolverOptions = {}): GeometricOptimizationResult
```

**Aliases:** `GeometricOptimization`

**See Also:** [`linearFractionalOptimization`](../l-1/linearFractionalOptimization.md)
<!-- END GENERATED -->

Geometric programming over positive variables (Wolfram `GeometricOptimization`).

## Details

- `geometricOptimization(objective, constraints?, opts?)` minimizes a posynomial — an array of `{ coef, powers }` monomials — over `x > 0`, subject to posynomial inequalities `p(x) <= m(x)` and monomial equalities.
- The substitution `x = exp(y)` makes the problem convex, and each posynomial enters the solver as a sum of exponential cones; the result `{ x, fun, success, status, nit }` reports the positive minimizer.
- An infimum of `0` that is never attained reports `'unbounded'` in `status`.

## Examples

### Basic Examples

Minimize `x + y` under `x*y >= 4`, encoded as `4 x^-1 y^-1 <= 1`:

```ts
const r = geometricOptimization(
  [
    { coef: 1, powers: [1, 0] },
    { coef: 1, powers: [0, 1] },
  ],
  [{ posynomial: [{ coef: 4, powers: [-1, -1] }] }]
);
r.x; // => [2.0000000000000018, 1.9999999999999993]
r.fun; // => 4.000000000000001
```

## See Also

[`conicOptimization`](../c-1/conicOptimization.md) carries the underlying cone stack, and [`linearFractionalOptimization`](../l-1/linearFractionalOptimization.md) optimizes ratios of linears.
