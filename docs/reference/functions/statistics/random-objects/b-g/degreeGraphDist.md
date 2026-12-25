# degreeGraphDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/graph-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/graph-models.ts)

**Surfaces:** functions export

**Usage**

```ts
degreeGraphDist(degrees: ArrayLike<number>): GraphDistribution
```

**See Also:** [`barabasiAlbertGraphDist`](barabasiAlbertGraphDist.md) · [`bernoulliGraphDist`](bernoulliGraphDist.md)
<!-- END GENERATED -->

Uniform random graph with a given degree sequence.

## Details

- `degreeGraphDist(dlist)` pairs the half-edges at random and repeats until the graph is simple, which gives exactly the uniform law; 1,000 failed pairings throw when the degrees are dense or very uneven.
- Wolfram: `DegreeGraphDistribution[dlist]`. The object carries `vertices`, `meanEdgeCount`, `pmf`, `logpmf`, `sample` and `sampleWith`.

## Examples

### Basic Examples

```ts
const d = degreeGraphDist([1, 1, 2]);
d.vertices; // => 3
d.pmf([
  [0, 2],
  [1, 2],
]); // => 1
```

## See Also

[`bernoulliGraphDist`](bernoulliGraphDist.md) draws the degrees from edges instead.
