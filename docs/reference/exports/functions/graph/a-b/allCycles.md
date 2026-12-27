# allCycles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
allCycles(input: GraphInput, options: AllCyclesOptions = {}): number[][]
```

**See Also:** [`allPaths`](allPaths.md) · [`canonicalGraph`](../c/canonicalGraph.md) · [`chromaticPolynomial`](../c/chromaticPolynomial.md) · [`findEulerianCycle`](../f-1/findEulerianCycle.md) · [`findHamiltonianCycle`](../f-1/findHamiltonianCycle.md) · [`findIndependentVertexSet`](../f-1/findIndependentVertexSet.md) · [`findVertexCover`](../f-1/findVertexCover.md) · [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md)
<!-- END GENERATED -->

Enumerate every simple cycle of a graph (MATLAB `allcycles`).

## Details

- Each cycle is a vertex sequence that starts at its smallest vertex index; the first vertex is not repeated at the end.
- `options.minCycleLength` and `options.maxCycleLength` bound the cycles, and an output cap limits the enumeration.
- A directed graph is searched for directed cycles, and an undirected graph for simple cycles.
- An acyclic graph returns an empty array.

## Examples

### Basic Examples

```ts
allCycles(cycleGraph(3)); // => [[0,1,2]]
allCycles(digraph([0, 1], [1, 0])); // => [[0,1]]
```

## See Also

[`allPaths`](allPaths.md), [`cycleBasis`](../c/cycleBasis.md), [`hasCycles`](../h/hasCycles.md).
