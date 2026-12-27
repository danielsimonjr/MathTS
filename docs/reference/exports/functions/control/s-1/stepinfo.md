# stepinfo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/simulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/simulation.ts)

**Surfaces:** functions export

**Usage**

```ts
stepinfo(yOrSys: LtiModelInput | ControlVectorInput, tOrOpts?: ControlVectorInput | StepInfoOptions, yfinalOrOpts?: number | StepInfoOptions, yinitOrOpts?: number | StepInfoOptions, maybeOpts?: StepInfoOptions): StepInfoResult
```

**See Also:** [`dimpulse`](../d/dimpulse.md) · [`dlsim`](../d/dlsim.md) · [`dstep`](../d/dstep.md) · [`impulse`](../i-k/impulse.md) · [`initial`](../i-k/initial.md) · [`lsim`](../l-m/lsim.md) · [`lsiminfo`](../l-m/lsiminfo.md) · [`stateResponse`](stateResponse.md)
<!-- END GENERATED -->

Step-response performance metrics.

## Details

- Returns `{ riseTime, transientTime, settlingTime, settlingMin, settlingMax, overshoot, undershoot, peak, peakTime }`.
- The rise time runs from 10 to 90 percent of `yfinal - yinit` with linear interpolation, and the settling time uses the 2 percent band.
- Accepts a single-input single-output model, or a sampled response with an optional time vector, `yfinal` and `yinit`.
- `opts` changes the rise limits and the settling threshold.
- A first-order lag has a rise time of about `2.197` and a settling time of about `3.912`.

## Examples

### Basic Examples

```ts
const r = stepinfo(tf([1], [1, 1]));
Math.round(r.riseTime * 1e6) / 1e6; // => 2.197225
Math.round(r.settlingTime * 1e6) / 1e6; // => 3.912026
```

## See Also

[`step`](step.md), [`lsiminfo`](../l-m/lsiminfo.md), [`damp`](../d/damp.md).
