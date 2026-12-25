# DiskMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/image-kernels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/image-kernels.ts)

**Surfaces:** functions export

**Usage**

```ts
DiskMatrix(r: KernelRadiusSpec, w?: KernelWidthSpec): number[][]
```

**See Also:** [`BoxMatrix`](../a-b/BoxMatrix.md) · [`CrossMatrix`](../c-1/CrossMatrix.md) · [`DiamondMatrix`](DiamondMatrix.md) · [`GaborMatrix`](../f-h/GaborMatrix.md) · [`GaussianMatrix`](../f-h/GaussianMatrix.md) · [`ShenCastanMatrix`](../s-1/ShenCastanMatrix.md)
<!-- END GENERATED -->

Build the disk (elliptical) kernel of radius `r`.

## Details

- `DiskMatrix(r, w?)` returns a 0/1 matrix of width `w` (default `2r+1`) with 1 where the normalized squared distance `((i-c1)/(r1+0.5))² + ((j-c2)/(r2+0.5))² <= 1` and 0 elsewhere, so the half-open cell centered disk covers radius `r` cells.
- `r` is a radius or `[r1, r2]` pair.

## Options

- `w` — canvas size: a positive integer or `[w1, w2]`. Default `2r+1` per axis.

## Examples

### Basic Examples

```ts
DiskMatrix(1); // => [[1, 1, 1], [1, 1, 1], [1, 1, 1]]
```

### Scope

```ts
DiskMatrix(2)[0]; // => [0, 1, 1, 1, 0]
```

## See Also

[`DiamondMatrix`](DiamondMatrix.md), [`BoxMatrix`](../a-b/BoxMatrix.md), and [`GaussianMatrix`](../g-i/GaussianMatrix.md) build the other neighborhood kernels.
