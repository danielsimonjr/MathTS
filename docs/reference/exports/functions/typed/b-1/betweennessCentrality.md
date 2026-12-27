# betweennessCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/centrality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function betweennessCentrality(
  adjInput: NativeMatrixInput<number[][]>,
  opts?: BetweennessOptions & CentralityRestartOptions
): Promise<BetweennessResult | BetweennessRestartResult>;
```

**See Also:** [`eigenvectorCentrality`](../e-1/eigenvectorCentrality.md) · [`pageRank`](../p-1/pageRank.md)
<!-- END GENERATED -->

Betweenness centrality per node, computed from shortest paths.

## Details

- `adjInput` — Adjacency matrix input.
- `opts` — Centrality and restart options.
- Returns a `Promise<BetweennessResult>`; the restart variant reports per-restart estimates.

## Examples

### Basic Examples

```ts
Array.from(
  (
    await betweennessCentrality([
      [0, 1],
      [1, 0],
    ])
  ).centrality
); // => [0, 0]
```

## See Also

[`pageRank`](../p-1/pageRank.md) and [`eigenvectorCentrality`](../e-1/eigenvectorCentrality.md) rank by flow.
