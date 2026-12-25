# svdBatched

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/batched-linalg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/batched-linalg.ts)

**Surfaces:** functions export

**Usage**

```ts
svdBatched(A: PageArrayInput, options: PageSvdOptions & ({ computeUv: false; } | { compute_uv: false; })): unknown
svdBatched(A: PageArrayInput, options?: PageSvdOptions | 'econ' | 'full'): PageSvdResult
```

**See Also:** [`choleskyBatched`](../c-1/choleskyBatched.md) · [`crossBatched`](../c-2/crossBatched.md) · [`detBatched`](../d/detBatched.md) · [`eigBatched`](../e-f/eigBatched.md) · [`invBatched`](../g-i/invBatched.md) · [`matmulBatched`](../m-n/matmulBatched.md) · [`solveBatched`](../s-1/solveBatched.md)
<!-- END GENERATED -->

SVD of stacked matrix pages.

## Details

- `svdBatched(A, options?)` runs `svd` per page of the last two axes (like `pagesvd` with batch broadcasting); the `computeUv` (`compute_uv`) and `fullMatrices` options match the single-page call.

## Options

- `options.computeUv` / `options.compute_uv` — return only `S` when `false`.
- `options.fullMatrices` — full-size factors.

## Examples

### Basic Examples

```ts
typeof svdBatched([
  [
    [3, 0],
    [0, 4],
  ],
]); // => 'object'
```

## See Also

[`pagesvd`](../p-1/pagesvd.md) carries page-axis options, and [`svd`](svd.md) is the single-page entry.
