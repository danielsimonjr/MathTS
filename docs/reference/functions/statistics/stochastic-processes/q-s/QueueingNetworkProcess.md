# QueueingNetworkProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/queueing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/queueing.ts)

**Surfaces:** functions export

**Usage**

```ts
QueueingNetworkProcess(gamma: readonly number[], routingMatrix: readonly (readonly number[])[], mu: readonly number[], c?: readonly number[], totalJobs?: number): QueueingNetworkProcessSpec
```

**See Also:** [`ErlangB`](../e-h/ErlangB.md) · [`ErlangC`](../e-h/ErlangC.md) · [`QueueProperties`](QueueProperties.md) · [`QueueingProcess`](QueueingProcess.md)
<!-- END GENERATED -->

Spec object of an open Jackson or closed Gordon-Newell queueing network.

## Details

- `QueueingNetworkProcess(gamma, routingMatrix, mu, c?, totalJobs?)` builds a frozen network spec of `n = gamma.length` nodes: `gamma` the external arrival rate per node, `routingMatrix` the row-stochastic routing probabilities (each entry in `[0, 1]`, rows summing to at most `1`), `mu` the service rate per node and `c` the servers per node (default all `1`).
- A positive `totalJobs` (a positive integer) closes the network as a Gordon-Newell cycle; without it the network is open.
- The spec carries `networkType` (`'open'` or `'closed'`), the frozen parameters, and `mean(t)`, `variance(t)` and `covariance(s, t)` moment functions; feed it to [`QueueProperties`](QueueProperties.md) for the steady-state metrics.

## Examples

### Basic Examples

```ts
const n = QueueingNetworkProcess(
  [2, 0],
  [
    [0.3, 0.7],
    [0, 0],
  ],
  [2.5, 4],
  [1, 2]
);
n.networkType; // => 'open'
QueueProperties(n).numNodes; // => 2
```

## See Also

[`QueueProperties`](QueueProperties.md) evaluates the network, and [`QueueingProcess`](QueueingProcess.md) builds a single-station spec.
