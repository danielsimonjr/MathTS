# dstep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
dstep(system: LtiModelInput, opts: TimeResponseOptions = {}): ControlTimeResponseResult
```

**See Also:** [`dimpulse`](dimpulse.md) · [`dlsim`](dlsim.md) · [`impulse`](../i-k/impulse.md) · [`initial`](../i-k/initial.md) · [`lsim`](../l-m/lsim.md) · [`lsiminfo`](../l-m/lsiminfo.md) · [`stateResponse`](../s-1/stateResponse.md) · [`step`](../s-1/step.md)
<!-- END GENERATED -->

Unit step response of a discrete-time model.

## Details

- Returns `{ t, y, x }`, and the sample times follow the sample time of the model.
- `opts` sets the time vector, the number of samples (`n`, default `100`), the initial state and the input channel.
- A continuous-time model throws `RangeError`.
- A first-order lag with pole `0.5` settles at `1` over samples `0, 0.5, 0.75`.

## Examples

### Basic Examples

```ts
const r = dstep(dlti([0.5], [1, -0.5], { dt: 0.1 }), { n: 3 });
r.t; // => [0,0.10000000000000002,0.20000000000000004]
r.y; // => [0,0.5,0.75]
```

## See Also

[`dimpulse`](dimpulse.md), [`dlsim`](dlsim.md), [`step`](../s-1/step.md).
