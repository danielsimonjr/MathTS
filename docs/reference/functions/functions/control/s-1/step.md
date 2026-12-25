# step

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
step(system: LtiModelInput, opts: TimeResponseOptions = {}): ControlTimeResponseResult
```

**See Also:** [`dimpulse`](../d/dimpulse.md) · [`dlsim`](../d/dlsim.md) · [`dstep`](../d/dstep.md) · [`impulse`](../i-k/impulse.md) · [`initial`](../i-k/initial.md) · [`lsim`](../l-m/lsim.md) · [`lsiminfo`](../l-m/lsiminfo.md) · [`stateResponse`](stateResponse.md)
<!-- END GENERATED -->

Unit step response of a continuous- or discrete-time model.

## Details

- Returns `{ t, y, x }`: the time vector, the output trajectory and the state trajectory.
- `opts` sets the time vector, the number of points (`n`, default `100`), the initial state and the input channel.
- A single-input single-output response is a flat array, so `y[1]` is the value at the second time point.
- A first-order lag reaches `0.6321205588285577` of its final value at one time constant.

## Examples

### Basic Examples

```ts
const r = step(tf([1], [1, 1]), { t: [0, 1, 2] });
r.t; // => [0,1,2]
r.y.length; // => 3
r.y[1]; // => 0.6321205588285577
```

## See Also

[`impulse`](../i-k/impulse.md), [`lsim`](../l-m/lsim.md), [`stepinfo`](stepinfo.md), [`dstep`](../d/dstep.md).
