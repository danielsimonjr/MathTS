# hnswSearcher

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/spatial-searchers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/spatial-searchers.ts)

**Surfaces:** functions export

**Usage**

```ts
hnswSearcher(X: readonly (readonly number[])[], opts?: HnswSearcherOptions): HnswSearcher
```

<!-- END GENERATED -->

Builds an HNSW approximate nearest-neighbor graph over reference points.

## Details

- `hnswSearcher(X, opts?)` constructs the `HnswSearcher` of `statistics/src/spatial-clustering/spatial-searchers.ts`: a Hierarchical Navigable Small World index (Malkov & Yashunin) over the `n x d` reference matrix `X`, matching MATLAB `hnswSearcher` semantics with 0-based indices.
- `opts` carries `distance` (any [`pdist`](../i-p/pdist.md) metric name, default `'euclidean'`), the metric parameters `p`, `w`, `V`/`scale`, `VI`/`cov`, plus the graph structure knobs `maxNumLinksPerNode` (`M`, default `16`, integer `>= 2`), `efConstruction` (default `100`), `efSearch` (default `50`) and the deterministic `seed` for level assignment.
- The result exposes `knnsearch(Y, { k?, efSearch? })` for approximate neighbors and `rangesearch(Y, { efSearch?, sortIndices? })` for radius queries, both returning `{ idx, dist }` with 0-based indices; readings `numObservations`, `numDimensions`, `distance`, `maxLevel` and the beam widths are also on the object.
- The default `ExhaustiveSearcher` class (a helper, not exported as a function) answers exact queries; HNSW trades exactness for speed on large `n`.

## Examples

### Basic Examples

```ts
const s = hnswSearcher(
  [
    [0, 0],
    [0, 1],
    [5, 5],
    [9, 9],
  ],
  { seed: 1 }
);
s.knnsearch([[0, 0.2]], { k: 2 });
// => { idx: [[0, 1]], dist: [[0.2, 0.8]] }
```

## See Also

[`pdist`](../i-p/pdist.md) measures all pairs at once.
