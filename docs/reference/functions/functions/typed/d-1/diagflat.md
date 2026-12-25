# diagflat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
diagflat(v: ArrayCreationInput, k = 0): unknown[][]
```

**See Also:** [`block`](../b-2/block.md) · [`diagMatrix`](diagMatrix.md) · [`repelem`](../r-1/repelem.md) · [`repmat`](../r-1/repmat.md) · [`tri`](../t-1/tri.md)
<!-- END GENERATED -->

Square diagonal matrix from a flattened 1-D list of values (`numpy.diagflat`).

## Details

- `v` — Flat or nested values, flattened in row-major order.
- `k` — Diagonal offset; the matrix is `(len + |k|)` square.

## Examples

### Basic Examples

```ts
diagflat([1, 2]); // => [[1, 0], [0, 2]]
```

## See Also

[`diagMatrix`](diagMatrix.md) also extracts a diagonal from a 2-D input.
