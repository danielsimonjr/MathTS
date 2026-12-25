# fillgaps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/multirate/interpolate-signal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/multirate/interpolate-signal.ts)

**Surfaces:** functions export

**Usage**

```ts
fillgaps(x: SignalInput, opts?: FillgapsOptions): number[]
```

**See Also:** [`interpolateSignal`](../i-3/interpolateSignal.md)
<!-- END GENERATED -->

Fill gaps in a signal from both sides.

## Details

- `fillgaps(x, opts?)` replaces the `NaN` samples by estimates from Burg autoregressive models of the samples on both sides, matching MATLAB `fillgaps`.
- The model before each gap predicts forwards, the one after it backwards, and the estimate moves linearly from the first prediction to the second; a gap at an end has one prediction.
- The samples between two gaps belong to both models, and only given samples enter a model.

## Examples

### Basic Examples

```ts
fillgaps([1, NaN, 3]).length; // => 3
```

## See Also

[`interpolateSignal`](../i-3/interpolateSignal.md) raises the sample rate instead of closing gaps.
