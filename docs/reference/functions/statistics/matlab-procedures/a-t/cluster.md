# cluster

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/mixture-and-clusters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/mixture-and-clusters.ts)

**Surfaces:** functions export

**Usage**

```ts
cluster(source: Pick<GaussianMixtureModel, 'cluster'>, argument: Rows): GmmClusterResult
cluster(source: Rows, argument: ClusterTreeOptions): number[] | number[][]
```

**See Also:** [`gmdistribution`](gmdistribution.md)
<!-- END GENERATED -->

Assigns cluster labels from a hierarchical tree or a Gaussian mixture.

## Details

- `cluster(Z, { cutoff | maxclust, criterion? })` cuts the linkage matrix `Z` into 1-based labels, as `fcluster` does; an array of thresholds gives one column each.
- `cluster(gm, X)` labels the rows of `X` with the 0-based components of a mixture (`gmdistribution` or a fit).

## Examples

### Basic Examples

```ts
cluster(
  [
    [0, 1, 1, 2],
    [2, 3, 5, 3],
  ],
  { cutoff: 2, criterion: 'distance' }
); // => [1, 1, 2]
```

## See Also

[`gmdistribution`](gmdistribution.md) builds the mixture form; `hierarchicalClustering` (not in the public index) builds the tree.
