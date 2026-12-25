# stationaryDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/process-distributions/process-slices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/process-distributions/process-slices.ts)

**Surfaces:** functions export

**Usage**

```ts
stationaryDist(process: SliceableProcess): Distribution
```

**See Also:** [`sliceDist`](sliceDist.md)
<!-- END GENERATED -->

Stationary (long-run) distribution of a stochastic process.

## Details

- Supported: discrete and continuous Markov chains (with several closed classes the limit depends on the initial distribution of the process), hidden Markov (the emissions), stationary linear time series, Ornstein-Uhlenbeck, Cox-Ingersoll-Ross, fractional Gaussian noise, telegraph, Bernoulli processes and queues with exponential arrivals and services. A process without a stationary law throws.
- A Markov chain returns a law on the state values; an Ornstein-Uhlenbeck process `mu`/`theta`/`sigma` returns the normal law with mean `mu` and standard deviation `sigma / sqrt(2*theta)`.

## Examples

### Basic Examples

```ts
const chain = DiscreteMarkovProcess(
  [1, 0],
  [
    [0.9, 0.1],
    [0.3, 0.7],
  ]
);
stationaryDist(chain).pmf(0); // => 0.75
const ou = OrnsteinUhlenbeckProcess(2, 1, 1);
stationaryDist(ou).mean; // => 2
stationaryDist(ou).std; // => 0.7071067811865476
```

## See Also

{sliceDist@process-distributions} gives the distribution at a finite time; {reliabilityDist@process-distributions} builds a lifetime from component lifetimes.
