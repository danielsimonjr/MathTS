# WhiteNoiseProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/white-noise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/white-noise.ts)

**Surfaces:** functions export

**Usage**

```ts
WhiteNoiseProcess(spec?: number | DistLike): WhiteNoiseProcessSpec
```

<!-- END GENERATED -->

Spec object of a Gaussian (or distribution) white-noise process.

## Details

- `WhiteNoiseProcess(spec?)` with a number `sigma` (default `1`) builds the discrete-time process of independent zero-mean Gaussians with variance `sigma^2`.
- A distribution object must have mean `0` and a positive variance; otherwise the call throws.
- The frozen spec exposes `variance()`, `autocovariance(lag)` (the variance at lag `0`, `0` elsewhere), `mean()`, `isStationary: true` and `isInvertible: true`, and works with `RandomFunction` and the process estimation functions.

## Examples

### Basic Examples

```ts
WhiteNoiseProcess(2).variance(); // => 4
WhiteNoiseProcess().kind; // => 'WhiteNoiseProcess'
```

## See Also

[`WeakStationarity`](WeakStationarity.md) and [`ToInvertibleTimeSeries`](ToInvertibleTimeSeries.md) read this process directly.
