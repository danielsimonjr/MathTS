# fgoalattain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/minimax.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/minimax.ts)

**Surfaces:** functions export

**Usage**

```ts
fgoalattain(fun: (x: number[]) => number[], x0: readonly number[], goal: ProgramVector, weight: ProgramVector | number, opts: FgoalattainOptions = {}): FgoalattainResult
```

**See Also:** [`fminimax`](../f-2/fminimax.md)
<!-- END GENERATED -->

Multiobjective goal attainment (MATLAB `fgoalattain`).

## Details

- `fgoalattain(fun, x0, goal, weight)` minimizes the scalar `gamma` such that `F_i(x) - weight_i * gamma <= goal_i` for every objective `F_i(x)`, and returns the solution with the objective vector `fval` and the attainment factor `attainfactor`.
- A zero weight makes a goal a hard limit; a negative weight reverses the direction so `F_i` must reach at least the goal, as in MATLAB.
- `opts` carries the linear and nonlinear constraints, Jacobians and solver settings shared with `fmincon`.

## Examples

### Basic Examples

Two conflicting goals along one variable; both miss by the same proportion and the attain factor is `1`:

```ts
const r = fgoalattain((x) => [x[0] ** 2, (x[0] - 2) ** 2], [0.5], [0, 0], [1, 1]);
r.attainfactor; // => 1
r.x; // => [1]
```

## See Also

[`fminimax`](../f-2/fminimax.md) minimizes the worst objective instead of the attainment factor, and [`fmincon`](../f-2/fmincon.md) handles a single-objective program.
