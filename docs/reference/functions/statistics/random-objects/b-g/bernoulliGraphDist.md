# bernoulliGraphDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/graph-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/graph-models.ts)

**Surfaces:** functions export

**Usage**

```ts
bernoulliGraphDist(n: number, p: number): GraphDistribution
```

**See Also:** [`barabasiAlbertGraphDist`](barabasiAlbertGraphDist.md) · [`degreeGraphDist`](degreeGraphDist.md)
<!-- END GENERATED -->

Erdos-Renyi random graph: every edge present independently with probability `p`.

## Details

- `bernoulliGraphDist(n, p)` returns a `GraphDistribution` with `vertices`, `meanEdgeCount` (`n (n-1)/2 * p`), `pmf`, `logpmf`, `sample` and `sampleWith(rng)`.
- Wolfram: `BernoulliGraphDistribution[n, p]`. The draw jumps over absent edges with geometric gaps, so its time grows with the edge count, not with `n^2`.

## Examples

### Basic Examples

```ts
bernoulliGraphDist(3, 0.5).pmf([[0, 1]]); // => 0.12500000000000003
bernoulliGraphDist(3, 0).pmf([]); // => 1
```

## See Also

[`degreeGraphDist`](degreeGraphDist.md) fixes the degree sequence instead; [`barabasiAlbertGraphDist`](barabasiAlbertGraphDist.md) grows preferentially.
