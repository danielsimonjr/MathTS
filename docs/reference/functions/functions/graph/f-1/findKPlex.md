# findKPlex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cohesive-coloring-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cohesive-coloring-search.ts)

**Surfaces:** functions export

**Usage**

```ts
findKPlex(input: GraphInput, k: number, options: CombinatorialSearchOptions = {}): number[]
```

**See Also:** [`edgeChromaticNumber`](../e/edgeChromaticNumber.md) · [`findKClan`](findKClan.md) · [`findKClub`](findKClub.md) · [`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md)
<!-- END GENERATED -->

Largest `k`-plex: a set in which every vertex misses at most `k - 1` of the others.

## Details

- In a set `S` every vertex is adjacent to at least `|S| - k` vertices of `S`, so a `1`-plex is a clique.
- Returns the ascending vertices of one largest plex.
- Direction, loops and parallel edges are ignored; `k` must be a positive integer.
- `options.maxSteps` bounds the search, and exceeding it throws `RangeError`.

## Examples

### Basic Examples

```ts
findKPlex(pathGraph(4), 2); // => [0,1,2]
```

## See Also

[`findKClub`](findKClub.md), [`findKClan`](findKClan.md), [`maxClique`](../m-o/maxClique.md).
