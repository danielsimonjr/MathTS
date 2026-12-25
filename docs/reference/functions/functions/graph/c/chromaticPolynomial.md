# chromaticPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
chromaticPolynomial(input: GraphInput): number[]
chromaticPolynomial(input: GraphInput, k: number): number
chromaticPolynomial(input: GraphInput, k?: number): number[] | number
```

**See Also:** [`allCycles`](../a-b/allCycles.md) · [`allPaths`](../a-b/allPaths.md) · [`canonicalGraph`](canonicalGraph.md) · [`findEulerianCycle`](../f-1/findEulerianCycle.md) · [`findHamiltonianCycle`](../f-1/findHamiltonianCycle.md) · [`findIndependentVertexSet`](../f-1/findIndependentVertexSet.md) · [`findVertexCover`](../f-1/findVertexCover.md) · [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md)
<!-- END GENERATED -->

Chromatic polynomial of a graph.

## Details

- Without `k`, returns the exact coefficients in ascending power order, so `P(G, k) = sum_i c_i k^i`.
- With `k`, evaluates the polynomial at that value.
- A graph with a self-loop has the polynomial `0`, because no proper coloring exists.
- The triangle gives `k^3 - 3k^2 + 2k`, whose coefficients are `[0, 2, -3, 1]`.

## Examples

### Basic Examples

```ts
chromaticPolynomial(completeGraph(3)); // => [0,2,-3,1]
chromaticPolynomial(cycleGraph(3), 4); // => 24
```

## See Also

[`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md), [`edgeChromaticNumber`](../e/edgeChromaticNumber.md), [`graphColoring`](../g-1/graphColoring.md).
