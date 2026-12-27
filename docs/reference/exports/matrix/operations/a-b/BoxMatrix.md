# BoxMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/image-kernels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/image-kernels.ts)

**Surfaces:** functions export

**Usage**

```ts
BoxMatrix(r: KernelRadiusSpec, w?: KernelWidthSpec): number[][]
```

**See Also:** [`CrossMatrix`](../c-1/CrossMatrix.md) · [`DiamondMatrix`](../d/DiamondMatrix.md) · [`DiskMatrix`](../d/DiskMatrix.md) · [`GaborMatrix`](../f-h/GaborMatrix.md) · [`GaussianMatrix`](../f-h/GaussianMatrix.md) · [`ShenCastanMatrix`](../s-1/ShenCastanMatrix.md)
<!-- END GENERATED -->

Build the rectangular box (moving-average) kernel of radius `r`.

## Details

- `BoxMatrix(r, w?)` returns a `w1 × w2` matrix of 0/1 entries with 1 inside the axis-aligned box of radius `r` around the center, and 0 elsewhere.
- `r` is a radius or `[r1, r2]` pair; the width defaults to `2r+1` per axis, and a `w` number or `[w1, w2]` pair sets the canvas size directly (at least `2r+1` entries wide).
- The center sits at `((w1-1)/2, (w2-1)/2)`, so an even `w` widens the box by the rounding of the comparison against the radius.

## Options

- `w` — canvas size: a positive integer or `[w1, w2]`. Default `2r+1` per axis.

## Examples

### Basic Examples

```ts
BoxMatrix(1); // => [[1, 1, 1], [1, 1, 1], [1, 1, 1]]
```

### Scope

```ts
BoxMatrix(1, 5); // => [[0, 0, 0, 0, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 0, 0, 0, 0]]
```

## See Also

[`DiskMatrix`](../d/DiskMatrix.md), [`DiamondMatrix`](../d/DiamondMatrix.md), and [`GaussianMatrix`](../f-h/GaussianMatrix.md) build related neighborhood kernels.
