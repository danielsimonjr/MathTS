# QueueProperties

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/queueing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/queueing.ts)

**Surfaces:** functions export

**Usage**

```ts
QueueProperties(qproc: QueueingProcessSpec): SingleQueuePropertiesResult
QueueProperties(qproc: QueueingNetworkProcessSpec): NetworkQueuePropertiesResult
QueueProperties(nodeRef: readonly [QueueingNetworkProcessSpec, number]): SingleQueuePropertiesResult
QueueProperties(target: QueueingProcessSpec | QueueingNetworkProcessSpec | readonly [QueueingNetworkProcessSpec, number], property: string): unknown
```

**See Also:** [`ErlangB`](../e-h/ErlangB.md) · [`ErlangC`](../e-h/ErlangC.md) · [`QueueingNetworkProcess`](QueueingNetworkProcess.md) · [`QueueingProcess`](QueueingProcess.md)
<!-- END GENERATED -->

Steady-state performance metrics of a queue, a network, or one network node.

## Details

- `QueueProperties(qproc)` on a [`QueueingProcess`](QueueingProcess.md) returns a frozen `SingleQueuePropertiesResult`: `stable`, `effectiveArrivalRate`, `utilization`, `throughput`, `emptyProbability`, `blockingProbability`, `waitingProbability`, `meanSystemSize`, `meanQueueLength`, `meanBusyServers`, `meanSystemTime`, `meanWaitingTime`, `varianceSystemSize` and, for finite capacities, `stateProbabilities`.
- On a [`QueueingNetworkProcess`](QueueingNetworkProcess.md) the result carries the network totals and the per-node `nodes` array; the node form takes a tuple `[network, nodeIndex]`.
- `QueueProperties(target, property)` reads one property by name.
- Infinite-capacity rates with `rho >= 1` mark the queue unstable: the size and time metrics are `Infinity`.

## Examples

### Basic Examples

```ts
const q = QueueingProcess(1, 2);
QueueProperties(q, 'utilization'); // => 0.5
```

## See Also

[`QueueingProcess`](QueueingProcess.md) and [`QueueingNetworkProcess`](QueueingNetworkProcess.md) build the specs, and [`ErlangC`](../e-h/ErlangC.md) is the underlying delay formula.
