# eigenvectorCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/centrality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function eigenvectorCentrality(
  adjInput: NativeMatrixInput<number[][]>,
  opts?: EigenvectorOptions & CentralityRestartOptions
): Promise<EigenvectorResult | EigenvectorRestartResult>;
```

**See Also:** [`betweennessCentrality`](../b-1/betweennessCentrality.md) · [`pageRank`](../p-1/pageRank.md)
<!-- END GENERATED -->

Eigenvector centrality scores per node.

## Details

- `adjInput` — Adjacency matrix input.
- `opts` — Centrality options.
- Returns a `Promise` of the per-node scores.

## Examples

### Basic Examples

```ts
const scores = await eigenvectorCentrality([
  [0, 1],
  [1, 0],
]);
Array.from(scores.centrality); // => [0.7071067811865476, 0.7071067811865476]
```

## See Also

[`pageRank`](../p-1/pageRank.md).
