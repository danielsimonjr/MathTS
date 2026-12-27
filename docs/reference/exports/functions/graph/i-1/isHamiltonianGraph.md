# isHamiltonianGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
isHamiltonianGraph(input: GraphInput, options: HamiltonianOptions = {}): boolean
```

**See Also:** [`allCycles`](../a-b/allCycles.md) · [`allPaths`](../a-b/allPaths.md) · [`canonicalGraph`](../c/canonicalGraph.md) · [`chromaticPolynomial`](../c/chromaticPolynomial.md) · [`findEulerianCycle`](../f-1/findEulerianCycle.md) · [`findHamiltonianCycle`](../f-1/findHamiltonianCycle.md) · [`findIndependentVertexSet`](../f-1/findIndependentVertexSet.md) · [`findVertexCover`](../f-1/findVertexCover.md)
<!-- END GENERATED -->

Test whether a graph holds a Hamiltonian cycle.

## Details

- Runs [`findHamiltonianCycle`](../f-1/findHamiltonianCycle.md) and reports whether it found a witness, so the same `maxSteps` budget applies.
- `options.directed` selects the reading of a matrix.
- A negative answer at the step budget means the search gave up, not that no cycle exists.

## Examples

### Basic Examples

```ts
isHamiltonianGraph(cycleGraph(4)); // => true
isHamiltonianGraph(pathGraph(4)); // => false
```

## See Also

[`findHamiltonianCycle`](../f-1/findHamiltonianCycle.md), [`isEulerianGraph`](../i-1/isEulerianGraph.md), [`hasCycles`](../h/hasCycles.md).
