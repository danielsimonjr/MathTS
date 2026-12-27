# vertexChromaticNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cohesive-coloring-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cohesive-coloring-search.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexChromaticNumber(input: GraphInput, options: CombinatorialSearchOptions = {}): number
```

**See Also:** [`edgeChromaticNumber`](../e/edgeChromaticNumber.md) · [`findKClan`](../f-1/findKClan.md) · [`findKClub`](../f-1/findKClub.md) · [`findKPlex`](../f-1/findKPlex.md)
<!-- END GENERATED -->

Chromatic number: the fewest colors for adjacent vertices that differ.

## Details

- Returns the exact value, while [`graphColoring`](../g-1/graphColoring.md) gives a fast greedy coloring that is only an upper bound.
- Direction and parallel edges are ignored.
- A vertex with a loop makes a coloring impossible, so the call throws `RangeError`; the empty graph reports `0`.
- `options.maxSteps` bounds the search.

## Examples

### Basic Examples

```ts
vertexChromaticNumber(cycleGraph(5)); // => 3
vertexChromaticNumber(cycleGraph(4)); // => 2
vertexChromaticNumber(completeGraph(4)); // => 4
```

## See Also

[`graphColoring`](../g-1/graphColoring.md), [`chromaticPolynomial`](../c/chromaticPolynomial.md), [`edgeChromaticNumber`](../e/edgeChromaticNumber.md).
