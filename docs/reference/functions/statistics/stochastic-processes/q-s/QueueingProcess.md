# QueueingProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/queueing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/queueing.ts)

**Surfaces:** functions export

**Usage**

```ts
QueueingProcess(arrival: number | DistLike, service: number | DistLike, c?: number, k?: number, m?: number): QueueingProcessSpec
```

**See Also:** [`ErlangB`](../e-h/ErlangB.md) · [`ErlangC`](../e-h/ErlangC.md) · [`QueueProperties`](QueueProperties.md) · [`QueueingNetworkProcess`](QueueingNetworkProcess.md)
<!-- END GENERATED -->

Spec object of a single-station queueing process with exact steady-state metrics.

## Details

- `QueueingProcess(arrival, service, c?, k?, m?)` builds a frozen spec: `arrival` and `service` are the exponential rates `lambda` and `mu` (positive numbers) or distribution objects (their means invert), `c` the server count (default `1`), `k` the capacity (default infinite, `>= c`) and `m` the calling population (default infinite).
- The kind follows the arguments: numbers give `M/M/1`, `M/M/c`, `M/M/c/k` or `M/M/c/k/m` (finite `m`); a numeric arrival with a distribution service is `M/G/1`, the reverse `G/M/1`, and two distributions `G/G/1`.
- The spec carries `mean(t)`, `variance(t)` and `covariance(s, t)`; [`QueueProperties`](QueueProperties.md) computes the steady-state metrics from it.

## Examples

### Basic Examples

```ts
const q = QueueingProcess(1, 2);
q.queueType; // => 'M/M/1'
QueueProperties(q, 'meanSystemSize'); // => 1
QueueProperties(q).meanWaitingTime; // => 0.5
```

## See Also

[`QueueProperties`](QueueProperties.md) evaluates the spec, and [`QueueingNetworkProcess`](QueueingNetworkProcess.md) chains several stations.
