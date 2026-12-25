# CrossMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/image-kernels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/image-kernels.ts)

**Surfaces:** functions export

**Usage**

```ts
CrossMatrix(r: KernelRadiusSpec, w?: KernelWidthSpec): number[][]
```

**See Also:** [`BoxMatrix`](../a-b/BoxMatrix.md) · [`DiamondMatrix`](../d/DiamondMatrix.md) · [`DiskMatrix`](../d/DiskMatrix.md) · [`GaborMatrix`](../g-i/GaborMatrix.md) · [`GaussianMatrix`](../g-i/GaussianMatrix.md) · [`ShenCastanMatrix`](../s-1/ShenCastanMatrix.md)
<!-- END GENERATED -->

Build the plus-shaped (cross) kernel of radius `r`.

## Details

- `CrossMatrix(r, w?)` returns a 0/1 matrix of width `w` (default `2r+1`) with 1 where the position lies on the horizontal or vertical `arm` through the center within radius `r`.
- `r` is a radius or `[r1, r2]` pair; the width defaults to `2r+1` per axis and a `w` argument sets the canvas directly.

## Options

- `w` — canvas size: a positive integer or `[w1, w2]`. Default `2r+1` per axis.

## Examples

### Basic Examples

```ts
CrossMatrix(1); // => [[0, 1, 0], [1, 1, 1], [0, 1, 0]]
```

## See Also

[`BoxMatrix`](../a-b/BoxMatrix.md), [`DiamondMatrix`](../d/DiamondMatrix.md), and [`DiskMatrix`](../d/DiskMatrix.md) build the other neighborhood kernels.
