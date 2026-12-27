# ddensd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dde-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dde-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
ddensd(ddefun: (t: number, y: number[], ydel: number[][], ypdel: number[][]) => number[] | number, dely: ((t: number, y: number[]) => number[] | number) | readonly number[] | number | null, delyp: ((t: number, y: number[]) => number[] | number) | readonly number[] | number | null, history: DdeHistoryInput, tspan: readonly number[], options?: DdeAdvancedOptions): DdeAdvancedSolution
```

**See Also:** [`ddesd`](ddesd.md)
<!-- END GENERATED -->

Neutral delay differential equation solver (MATLAB `ddensd`).

## Details

- `ddensd(ddefun, dely, delyp, history, tspan)` integrates `y'(t) = ddefun(t, y(t), ydel, ypdel)` where `ydel[k] = y(dely_k(t, y))` and `ypdel[m] = y'(delyp_m(t, y))` — neutral means the derivative itself appears delayed.
- Delayed derivative values come analytically from the C^1 cubic-Hermite extension on `(t0, t]` and from `options.historyDeriv` (or finite differences of `history`) before `t0`.
- `dely` or `delyp` may be `null` or `[]` to drop either kind of delay; `options.jumps`, `options.events` and `options.tEval` are supported.
- The result `{ t, y, yp, sol, stats }` pairs each output time with states and derivatives, a continuous interpolant that `deval` reads, and the call statistics.

## Examples

### Basic Examples

A neutral system with one state delay and one derivative delay:

```ts
const r = ddensd(
  (t, y, ydel, ypdel) => [ydel[0][0] + ypdel[0][0]],
  (t) => [t - 1],
  (t) => [t - 1],
  (t) => [1],
  [0, 2]
);
r.y.at(-1); // => [4.500003171286195]
r.yp.at(-1); // => [3.4371051234408476]
```

## See Also

[`ddesd`](ddesd.md) covers the standard (retarded) case, and [`deval`](deval.md) reads the solution's interpolant.
