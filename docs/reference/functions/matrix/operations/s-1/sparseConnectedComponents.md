# sparseConnectedComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseConnectedComponents(A: SparseMatrixInput, opts?: ConnectedComponentsOptions): ConnectedComponentsResult
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`spaugment`](../s-2/spaugment.md)
<!-- END GENERATED -->

Label the connected components of a sparse adjacency pattern.

## Details

- `sparseConnectedComponents(A, opts?)` labels the components of the square nonzero pattern: the result carries `count` and per-node `labels`. Defaults read the pattern as a directed graph with `'weak'` connection; `connection: 'strong'` uses the directed strongly connected components.

## Options

- `opts.directed` — read the pattern as directed (default `true`).
- `opts.connection` — `'weak'` (default) or `'strong'`.

## Examples

### Basic Examples

```ts
const r = sparseConnectedComponents([
  [1, 1],
  [1, 0],
]);
r.count; // => 1
```

## See Also

[`etree`](../e-f/etree.md) derives the elimination tree and [`dissect`](../d/dissect.md) the separator ordering from the same pattern.
