# minimizeConstrained

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/constrained.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/constrained.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
minimizeConstrained(f: (x: number[]) => number, initial: OptimizerPoint, opts?: ConstrainedOptions<number>): ConstrainedResult
minimizeConstrained(f: (x: UnitInstance[]) => NumericOrUnit, initial: readonly UnitInstance[], opts?: ConstrainedOptions<UnitInstance>): UnitConstrainedResult
minimizeConstrained(f: (x: NumericOrUnit[]) => NumericOrUnit, initial: readonly NumericOrUnit[] | ReadonlyArray<readonly NumericOrUnit[]>, opts?: ConstrainedOptions<NumericOrUnit>): UnitConstrainedResult
minimizeConstrained(f: (x: number[]) => UnitInstance, initial: OptimizerPoint, opts?: ConstrainedOptions<number>): UnitConstrainedResult
minimizeConstrained(f: (x: NumericOrUnit[]) => NumericOrUnit, initial: UnitOptimizerPoint, opts?: ConstrainedOptions<NumericOrUnit>): ConstrainedResult | UnitConstrainedResult
minimizeConstrained(f: (x: never) => unknown, initial: UnitOptimizerPoint, opts: ConstrainedOptions<never> = {}): ConstrainedResult | UnitConstrainedResult
```

<!-- END GENERATED -->

Constrained minimization with equality and inequality constraints.

## Details

- `minimizeConstrained(f, x0, opts)` minimizes a scalar objective under the equality functions `opts.eq` (each `h(x) = 0`), the inequalities `opts.ineq` (`g(x) <= 0`), box `opts.bounds` and the optional nonlinear pairs; the augmented-Lagrangian outer loop drives the violation under `opts.tol`.
- The result carries `x`, `fx`, `constraintViolation`, `outerIterations`, `converged` and the status classification (`'optimal'`, `'infeasible'` or `'max-iterations'`).
- Plain numbers and unit vectors both pass through, preserving units end to end.

## Examples

### Basic Examples

Minimize `x^2 + y^2` on the line `x + y = 1`:

```ts
const r = minimizeConstrained((v) => v[0] ** 2 + v[1] ** 2, [0, 0], {
  eq: [(v) => v[0] + v[1] - 1],
});
r.x; // => [0.4999999969131874, 0.4999999969131874]
r.fx; // => 0.49999999382637483
```

## See Also

[`fmincon`](../f-2/fmincon.md) is the MATLAB shape of the same program, [`fminSlsqp`](../f-1/fminSlsqp.md) the SciPy one, and [`convexOptimization`](../c-1/convexOptimization.md) certifies global minima.
