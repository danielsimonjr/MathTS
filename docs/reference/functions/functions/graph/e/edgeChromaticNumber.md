# edgeChromaticNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cohesive-coloring-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cohesive-coloring-search.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeChromaticNumber(input: GraphInput, options: CombinatorialSearchOptions = {}): number
```

**See Also:** [`findKClan`](../f-1/findKClan.md) · [`findKClub`](../f-1/findKClub.md) · [`findKPlex`](../f-1/findKPlex.md) · [`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md)
<!-- END GENERATED -->

Edge chromatic number (the chromatic index): the fewest colors for edges that share a vertex.

## Details

- A simple graph with largest degree `D` needs `D` or `D + 1` colors (Vizing), and a bipartite graph needs exactly `D` (Kőnig).
- Parallel edges need different colors; loops and direction are ignored.
- Reports `0` for a graph without edges.
- `options.maxSteps` bounds the search, and exceeding it throws `RangeError`.

## Examples

### Basic Examples

```ts
edgeChromaticNumber(petersenGraph()); // => 4
edgeChromaticNumber(cycleGraph(4)); // => 2
edgeChromaticNumber(completeGraph(4)); // => 3
```

## See Also

[`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md), [`chromaticPolynomial`](../c/chromaticPolynomial.md), [`lineGraph`](../j-l/lineGraph.md).
