# fminimax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/minimax.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/minimax.ts)

**Surfaces:** functions export

**Usage**

```ts
fminimax(fun: (x: number[]) => number[], x0: readonly number[], opts: FminimaxOptions = {}): FminimaxResult
```

**See Also:** [`fgoalattain`](../f-1/fgoalattain.md)
<!-- END GENERATED -->

Minimize the worst of several objectives (MATLAB `fminimax`).

## Details

- `fminimax(fun, x0, opts)` minimizes `max_i F_i(x)` with a smooth reformulation — one extra variable and a constraint per objective — and returns `{ x, fval, maxfval, success, exitflag, ... }` where `fval` lists the objective values.
- Zero-weight objectives are hard maxima; the result's `maxfval` is the largest objective at the solution, and `objectiveMultipliers` the per-objective weights the dual reports.
- Linear and nonlinear constraints and Jacobians ride on `opts` as in `fmincon`.

## Examples

### Basic Examples

Two parabolas along one variable balance at the midpoint:

```ts
const r = fminimax((x) => [x[0] * x[0], (x[0] - 2) ** 2], [0]);
r.x; // => [1]
r.fval; // => [1, 1]
r.maxfval; // => 1
```

## See Also

[`fgoalattain`](../f-1/fgoalattain.md) balances against goals instead of the worst case, and [`fmincon`](../f-1/fmincon.md) carries one objective.
