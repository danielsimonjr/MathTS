# tri

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
tri(n: number, m?: number, k = 0): number[][]
```

**See Also:** [`block`](../b-2/block.md) · [`diagMatrix`](../d-1/diagMatrix.md) · [`diagflat`](../d-1/diagflat.md) · [`repelem`](../r-1/repelem.md) · [`repmat`](../r-1/repmat.md)
<!-- END GENERATED -->

2-D array with ones at and below the `k`-th diagonal and zeros elsewhere (`numpy.tri`).

## Details

- `n`, `m` — Row and column counts (`m` defaults to `n`).
- `k` — Diagonal offset; `0` starts the ones band at the main diagonal.

## Examples

### Basic Examples

```ts
tri(2, 3); // => [[1, 0, 0], [1, 1, 0]]
```

## See Also

[[`diagflat`](../d-1/diagflat.md)](../d-1/diagflat.md) and [`diagMatrix`](../d-1/diagMatrix.md) build diagonal matrices.
