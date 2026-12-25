# WeakStationarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/stationarity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/stationarity.ts)

**Surfaces:** functions export

**Usage**

```ts
WeakStationarity(process: AnyStochasticProcess): boolean
```

**See Also:** [`ToInvertibleTimeSeries`](ToInvertibleTimeSeries.md)
<!-- END GENERATED -->

Decides from the parameters whether a process is weakly stationary.

## Details

- `WeakStationarity(process)` answers whether the mean of the process does not depend on time and the covariance depends only on the time difference.
- Linear and volatility processes (AR through GARCH) are stationary by the parameter condition, and a process with fixed initial values (`init`) is not; white noise, Bernoulli and fractional Gaussian noise are always `true`; Ornstein-Uhlenbeck and Cox-Ingersoll-Ross are `true` without a fixed start, telegraph with the start `'stationary'`.
- Markov chains (discrete and continuous) and hidden Markov processes are tested on the first two moments of their values (emissions for the hidden case); Wiener, Brownian motions, Brownian bridge, random walk, binomial, Poisson and renewal processes are `false`.
- Ito, Stratonovich, queueing and transformed processes throw `TypeError`, because their answer does not follow from the parameters alone. For a test on data use the `adfuller` record of the statistical-models pages.

## Examples

### Basic Examples

```ts
WeakStationarity(ARMAProcess([0.5], [0.3], 1)); // => true
WeakStationarity(WhiteNoiseProcess()); // => true
WeakStationarity(WienerProcess()); // => false
```

## See Also

[`ToInvertibleTimeSeries`](ToInvertibleTimeSeries.md) returns the invertible representative of a linear process.
