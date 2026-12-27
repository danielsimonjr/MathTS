# findKClan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cohesive-coloring-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cohesive-coloring-search.ts)

**Surfaces:** functions export

**Usage**

```ts
findKClan(input: GraphInput, k: number, options: CombinatorialSearchOptions = {}): number[]
```

**See Also:** [`edgeChromaticNumber`](../e/edgeChromaticNumber.md) · [`findKClub`](findKClub.md) · [`findKPlex`](findKPlex.md) · [`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md)
<!-- END GENERATED -->

Largest `k`-clan: a `k`-clique whose induced subgraph also has diameter at most `k`.

## Details

- A `k`-clique holds vertices at distance at most `k` from each other in the graph, and a clan also keeps that diameter inside the set.
- Returns the ascending vertices of one largest clan, or `[]` when no `k`-clique is a `k`-clan.
- Direction, loops and weights are ignored; `k` must be a positive integer.
- `options.maxSteps` bounds the search, and exceeding it throws `RangeError`.

## Examples

### Basic Examples

```ts
findKClan(pathGraph(5), 1); // => [0,1]
```

## See Also

[`findKClub`](findKClub.md), [`findKPlex`](findKPlex.md), [`maxClique`](../m-o/maxClique.md).
