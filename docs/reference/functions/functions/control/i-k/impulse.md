# impulse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
impulse(system: LtiModelInput, opts: TimeResponseOptions = {}): ControlTimeResponseResult
```

**See Also:** [`dimpulse`](../d/dimpulse.md) · [`dlsim`](../d/dlsim.md) · [`dstep`](../d/dstep.md) · [`initial`](initial.md) · [`lsim`](../l-m/lsim.md) · [`lsiminfo`](../l-m/lsiminfo.md) · [`stateResponse`](../s-1/stateResponse.md) · [`step`](../s-1/step.md)
<!-- END GENERATED -->

Unit impulse response of a continuous- or discrete-time model.

## Details

- Returns `{ t, y, x }`: the time vector, the output trajectory and the state trajectory.
- `opts` sets the time vector, the number of points (`n`, default `100`), the initial state and the input channel.
- A first-order lag decays as `exp(-t)`, so the value at one second is about `0.368`.
- [`dimpulse`](../d/dimpulse.md) is the discrete unit-pulse response, which is a different signal.

## Examples

### Basic Examples

```ts
const r = impulse(tf([1], [1, 1]), { t: [0, 0.5, 1] });
r.y.length; // => 3
Math.round(r.y[2] * 1e6) / 1e6; // => 0.367879
```

## See Also

[`step`](../s-1/step.md), [`dimpulse`](../d/dimpulse.md), [`lsim`](../l-m/lsim.md).
