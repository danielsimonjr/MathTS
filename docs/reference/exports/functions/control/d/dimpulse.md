# dimpulse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
dimpulse(system: LtiModelInput, opts: TimeResponseOptions = {}): ControlTimeResponseResult
```

**See Also:** [`dlsim`](dlsim.md) · [`dstep`](dstep.md) · [`impulse`](../i-k/impulse.md) · [`initial`](../i-k/initial.md) · [`lsim`](../l-m/lsim.md) · [`lsiminfo`](../l-m/lsiminfo.md) · [`stateResponse`](../s-1/stateResponse.md) · [`step`](../s-1/step.md)
<!-- END GENERATED -->

Discrete-time unit pulse response.

## Details

- The input is `1` at the first sample and `0` afterwards, which is the discrete counterpart of an impulse.
- `opts` sets the time vector, the number of samples (`n`, default `100`), the initial state and the input channel.
- Returns `{ t, y, x }`.
- A continuous-time model throws `RangeError`.

## Examples

### Basic Examples

```ts
dimpulse(dlti([0.5], [1, -0.5], { dt: 0.1 }), { n: 3 }).y.length; // => 3
```

## See Also

[`dstep`](dstep.md), [`dlsim`](dlsim.md), [`impulse`](../i-k/impulse.md).
