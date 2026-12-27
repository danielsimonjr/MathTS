# findKClub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cohesive-coloring-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cohesive-coloring-search.ts)

**Surfaces:** functions export

**Usage**

```ts
findKClub(input: GraphInput, k: number, options: CombinatorialSearchOptions = {}): number[]
```

**See Also:** [`edgeChromaticNumber`](../e/edgeChromaticNumber.md) · [`findKClan`](findKClan.md) · [`findKPlex`](findKPlex.md) · [`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md)
<!-- END GENERATED -->

Largest `k`-club: a vertex set whose induced subgraph has diameter at most `k`.

## Details

- A `1`-club is a clique, and a `k`-club only bounds the distances inside the set.
- Returns the ascending vertices of one largest club.
- Direction, loops and weights are ignored; `k` must be a positive integer.
- `options.maxSteps` bounds the search, and exceeding it throws `RangeError`.

## Examples

### Basic Examples

```ts
findKClub(pathGraph(5), 2); // => [0,1,2]
```

## See Also

[`findKClan`](findKClan.md), [`findKPlex`](findKPlex.md), [`maxClique`](../m-o/maxClique.md).
