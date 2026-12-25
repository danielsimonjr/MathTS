# findMinimumCostFlow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/min-cost-flow.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/min-cost-flow.ts)

**Surfaces:** functions export

**Usage**

```ts
findMinimumCostFlow(input: GraphInput, source: GraphNodeRef, sink: GraphNodeRef, options?: MinimumCostFlowOptions): MinimumCostFlowResult
findMinimumCostFlow(input: GraphInput, supplies: readonly number[], options?: Pick<MinimumCostFlowOptions, 'costs'>): MinimumCostFlowResult
findMinimumCostFlow(input: GraphInput, sourceOrSupplies: GraphNodeRef | readonly number[], sink?: GraphNodeRef | MinimumCostFlowOptions, options?: MinimumCostFlowOptions): MinimumCostFlowResult
```

<!-- END GENERATED -->

Minimum-cost flow between a source and a sink, or from a supply vector.

## Details

- With `source` and `sink` the call minimizes the cost among the maximum flows, or among the flows of value `options.demand`.
- A supply vector gives one value per vertex: positive ships, negative receives, and the sum is zero.
- An edge capacity is its `capacity`, or its weight when it carries none, as for [`maxFlow`](../m-o/maxFlow.md).
- An undirected edge carries flow either way, and a directed edge may carry a negative cost; capacities that cannot carry the demand throw `RangeError`.

## Examples

### Basic Examples

```ts
const g = digraph([{ from: 0, to: 1, capacity: 2, attributes: { cost: 3 } }]);
const r = findMinimumCostFlow(g, 0, 1);
r.cost; // => 6
r.value; // => 2
```

## See Also

[`maxFlow`](../m-o/maxFlow.md), [`minCut`](../m-o/minCut.md), [`edgeCapacity`](../e/edgeCapacity.md).
