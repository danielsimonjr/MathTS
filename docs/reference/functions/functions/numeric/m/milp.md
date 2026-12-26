# milp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/milp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/milp.ts)

**Surfaces:** functions export

**Usage**

```ts
milp(c: ProgramVector, opts: MilpOptions = {}): MilpResult
```

**See Also:** [`intlinprog`](../i/intlinprog.md)
<!-- END GENERATED -->

SciPy-style mixed-integer linear programming (`scipy.optimize.milp`).

## Details

- `milp(c, opts)` minimizes `c^T x` under the constraint objects of `opts.constraints` (each a `LinearConstraint` on one `lb <= A x <= ub` row), the variable `bounds` (default `x >= 0`), and `integrality` — per variable — selecting continuous, integer, semi-continuous or semi-integer variables.
- The result carries the best point, the objective and the proven dual bound; `opts.mip` limits (node count, gap, and so on) tune the branch-and-bound.

## Examples

### Basic Examples

Maximize `x + y` under `2x + 2y <= 3` with both variables integer, which lands on `1`:

```ts
milp([-1, -1], { integrality: 1, constraints: new LinearConstraint([[2, 2]], -Infinity, 3) }).fun; // => -1
```

## See Also

[`intlinprog`](../i/intlinprog.md) is the MATLAB-named entry to the same engine, and [`integerConstraint`](../i/integerConstraint.md) carries the semicontinuous variables.
