# diagMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
diagMatrix(v: ArrayCreationInput, k = 0): unknown[] | unknown[][]
```

**See Also:** [`block`](../b-2/block.md) · [`diagflat`](diagflat.md) · [`repelem`](../r-1/repelem.md) · [`repmat`](../r-1/repmat.md) · [`tri`](../t-1/tri.md)
<!-- END GENERATED -->

Diagonal extraction and construction in the NumPy `diag` shape, unlike mathjs `diag`.

## Details

- `v` — 1-D values (builds a square diagonal matrix) or 2-D rectangular input (extracts the `k`-th diagonal as a 1-D array).
- `k` — Diagonal offset; the built matrix is `(n + |k|)` square, not `n × (n + |k|)`.

## Examples

### Basic Examples

```ts
diagMatrix([
  [1, 2],
  [3, 4],
]); // => [1, 4]
```

## See Also

[[`diagflat`](diagflat.md)](diagflat.md) builds a diagonal matrix from a flat list.
