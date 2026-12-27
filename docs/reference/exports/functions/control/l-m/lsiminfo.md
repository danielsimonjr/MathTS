# lsiminfo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
lsiminfo(yInput: ControlVectorInput, tOrOpts?: ControlVectorInput | LsimInfoOptions, yfinalOrOpts?: number | LsimInfoOptions, maybeOpts?: LsimInfoOptions): LsimInfoResult
```

**See Also:** [`dimpulse`](../d/dimpulse.md) · [`dlsim`](../d/dlsim.md) · [`dstep`](../d/dstep.md) · [`impulse`](../i-k/impulse.md) · [`initial`](../i-k/initial.md) · [`lsim`](lsim.md) · [`stateResponse`](../s-1/stateResponse.md) · [`step`](../s-1/step.md)
<!-- END GENERATED -->

Response characteristics of a simulated trajectory.

## Details

- Returns `{ settlingTime, min, minTime, max, maxTime }`.
- The time vector defaults to `0 .. N-1`, and `yfinal` defaults to the last sample.
- The settling time uses the `2` percent band around `yfinal` with linear interpolation.
- `opts` changes the settling threshold.

## Examples

### Basic Examples

```ts
const r = lsiminfo([0, 0.5, 0.9, 0.99, 1.0], [0, 1, 2, 3, 4]);
r.settlingTime; // => 2.888888888888889
r.max; // => 1
```

## See Also

[`stepinfo`](../s-1/stepinfo.md), [`lsim`](lsim.md), [`step`](../s-1/step.md).
