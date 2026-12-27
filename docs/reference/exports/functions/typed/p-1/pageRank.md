# pageRank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/centrality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function pageRank(
  adjInput: NativeMatrixInput<number[][]>,
  opts?: PageRankOptions & CentralityRestartOptions
): Promise<PageRankResult | PageRankRestartResult>;
```

**See Also:** [`betweennessCentrality`](../b-1/betweennessCentrality.md) · [`eigenvectorCentrality`](../e-1/eigenvectorCentrality.md)
<!-- END GENERATED -->

PageRank scores per node.

## Details

- `adjInput` — Adjacency matrix input.
- `opts` — Damping and restart options.
- Returns a `Promise<PageRankResult>`.

## Examples

### Basic Examples

```ts
Array.from(
  (
    await pageRank([
      [0, 1],
      [1, 0],
    ])
  ).ranks
); // => [0.5, 0.5]
```

## See Also

[`eigenvectorCentrality`](../e-1/eigenvectorCentrality.md).
