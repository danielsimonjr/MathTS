# ddesd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dde-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dde-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
ddesd(ddefun: (t: number, y: number[], Z: number[][]) => number[] | number, delay: DdesdDelayInput, history: DdeHistoryInput, tspan: readonly number[], options: DdeAdvancedOptions = {}): DdeAdvancedSolution
```

**See Also:** [`ddensd`](ddensd.md)
<!-- END GENERATED -->

Delay differential equation solver with general delays (MATLAB `ddesd`).

## Details

- `ddesd(ddefun, delay, history, tspan)` integrates `y'(t) = ddefun(t, y(t), Z)` where `Z[k] = y(d_k)` for the delay-time functions `delay(t, y) => d_k`, each satisfying `d_k <= t`, with state-dependent, constant lag (as `ODE-delay` specs) and distributed delay forms.
- `history` is a function `phi(t)` for `t <= t0` or a constant state; the integration runs forward on `[t0, tf]` and returns a `{ t, y, sol, ... }` solution whose continuous interpolant `deval` evaluates.
- Vanishing and small delays are handled with iterative step refinement; `options` carries tolerances, events and evaluation points.

## Examples

### Basic Examples

The machine-shop delay equation `y'(t) = -y(t - 1)` with history `y(t) = 1`:

```ts
const r = ddesd(
  (t, y, z) => -z[0],
  (t, y) => t - 1,
  (t) => [1],
  [0, 4]
);
r.y.at(-1); // => [0.2083332821655558]
```

### Possible Issues

A delay function must return the delayed time `d <= t`, not a positive lag:

```ts
(() => {
  try {
    ddesd(
      (t, y, z) => -z[0],
      (t, y) => 1,
      (t) => [1],
      [0, 4]
    );
  } catch (e) {
    return e.message.includes('future delay');
  }
})(); // => true
```

## See Also

[`ddensd`](ddensd.md) adds neutral derivative delays, [`odeDelay`](../o/odeDelay.md) builds the distributed-delay spec, and [`deval`](deval.md) evaluates the solution.
