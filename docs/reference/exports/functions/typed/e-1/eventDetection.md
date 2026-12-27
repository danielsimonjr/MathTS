# eventDetection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/ode.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
eventDetection(f: (t: f64, y: number[]) => number[], y0Input: ScientificVector, tspanInput: [f64, f64] | VectorMatrix, event: (t: f64, y: number[]) => f64): ODESolution & { eventTime?: f64; }
```

**See Also:** [`odeAdaptiveStep`](../o/odeAdaptiveStep.md) · [`solveBVP`](../s-2/solveBVP.md) · [`solveODESystem`](../s-2/solveODESystem.md) · [`stiffODESolver`](../s-2/stiffODESolver.md)
<!-- END GENERATED -->

Integrate a system of ODEs until the first detected sign change of an event function.

## Details

- `eventDetection(f, y0, tspan, event)` starts from the vector `y0` and advances with 1,000 equal Runge–Kutta steps over `tspan`. The callback `f(t, y)` supplies the derivatives.
- When consecutive values of `event(t, y)` have opposite signs, bisection locates the crossing. The last entries of `t` and `y` give the event time and state. The result also includes `eventTime`.
- A zero at a step endpoint or a tangency can go undetected. If no step brackets a sign change, the solution runs to the end of the interval and omits `eventTime`.

## Examples

### Basic Examples

Find the half-life of a quantity that decays at unit rate.

```ts
const decay = eventDetection(
  (t, y) => [-y[0]],
  [1],
  [0, 1],
  (t, y) => y[0] - 0.5
);
Math.abs(decay.eventTime - Math.log(2)) < 1e-8; // => true
Math.abs(decay.y.at(-1)[0] - 0.5) < 1e-8; // => true
```

### Possible Issues

Squaring the residual removes the sign change at the target.

```ts
const touch = eventDetection(
  () => [1],
  [0],
  [0, 1],
  (t, y) => (y[0] - 0.5) ** 2
);
touch.eventTime === undefined; // => true
```

## See Also

[`solveODESystem`](../s-2/solveODESystem.md) integrates without events.
