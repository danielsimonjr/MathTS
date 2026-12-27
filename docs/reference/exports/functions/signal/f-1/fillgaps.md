# fillgaps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/multirate/interpolate-signal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/multirate/interpolate-signal.ts)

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
- `maxlen` limits the number of observed samples on each side used to estimate a gap. The default `order` is `'aic'` for automatic model selection. An entirely missing signal raises a `RangeError`.

## Examples

### Basic Examples

```ts
fillgaps([1, 1, 1, NaN, 1, 1, 1], { order: 1 }); // => [1, 1, 1, 1, 1, 1, 1]
```

### Possible Issues

With only one observation on each side, autoregression has too little history to infer a trend. For a straight line between endpoints, select linear interpolation.

```ts
fillgaps([1, NaN, 3]); // => [1, 0, 3]
synthesizeMissingValues([1, NaN, 3]); // => [1, 2, 3]
```

## See Also

[`interpolateSignal`](../i-3/interpolateSignal.md) raises the sample rate instead of closing gaps.
