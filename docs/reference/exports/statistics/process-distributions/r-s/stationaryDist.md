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

Finds a probability law that stays unchanged under the evolution of a stochastic process.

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

### Possible Issues

The stationary law of an alternating chain gives each state probability one half. Starting in state 0, the chain returns there at every even step, so the finite-time distributions never converge.

```ts
const chain = DiscreteMarkovProcess(0, [
  [0, 1],
  [1, 0],
]);
stationaryDist(chain).pmf(0); // => 0.5
sliceDist(chain, 1).pmf(0); // => 0
sliceDist(chain, 2).pmf(0); // => 1
```

## See Also

[`sliceDist`](sliceDist.md) gives the distribution at a finite time; [`reliabilityDist`](reliabilityDist.md) builds a lifetime from component lifetimes.
