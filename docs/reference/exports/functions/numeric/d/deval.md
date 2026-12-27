# deval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dense-output.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dense-output.ts)

**Surfaces:** functions export

**Usage**

```ts
deval(sol: DevalSource, xint: number | readonly number[], idxOrOptions?: number | readonly number[] | { returnDerivative?: boolean; allowExtrapolation?: boolean; }, optionsArg?: { returnDerivative?: boolean; allowExtrapolation?: boolean; }): number[] | number[][] | { y: number[] | number[][]; yp: number[] | number[][]; }
```

<!-- END GENERATED -->

Dense evaluation of an ODE, BVP, DDE or DAE solution (MATLAB `deval`).

## Details

- `deval(sol, xint, idx?, options?)` evaluates the continuous extension of the solution `sol` — an `IvpSolution`, a solver result carrying `sol`, or `{ t, y }` arrays — at query times `xint` inside the solution domain `[tMin, tMax]`.
- A scalar `xint` gives one state vector; an array gives one row per query; `idx` (0-based) selects state components, and `options.returnDerivative: true` returns `{ y, yp }` with first derivatives; `options.allowExtrapolation` permits points past the domain.
- The evaluator works for the IVP, BVP and DDE result shapes alike, so one call style reads every solver output.

## Examples

### Basic Examples

Evaluate an ODE solution at midpoints between its steps:

```ts
const r = Adams(1, 0, 1, 4, (t, y) => y);
deval(r, 0.5); // => [1.6487211740336]
deval(r, [0.25, 0.75]); // => [[1.2840253267009996], [2.1170001795318782]]
```

### Possible Issues

Points outside the domain need the explicit opt-in:

```ts
const r = Adams(1, 0, 1, 4, (t, y) => y);
(() => {
  try {
    deval(r, 2);
  } catch (e) {
    return e.message.includes('deval');
  }
})(); // => true
```

## See Also

[`bvp4c`](../b-2/bvp4c.md), [`ddesd`](ddesd.md) and [`solveIvp`](../s-2/solveIvp.md) produce the solutions this reads.
