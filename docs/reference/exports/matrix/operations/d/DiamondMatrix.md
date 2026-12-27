# DiamondMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/image-kernels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/image-kernels.ts)

**Surfaces:** functions export

**Usage**

```ts
DiamondMatrix(r: KernelRadiusSpec, w?: KernelWidthSpec): number[][]
```

**See Also:** [`BoxMatrix`](../a-b/BoxMatrix.md) · [`CrossMatrix`](../c-1/CrossMatrix.md) · [`DiskMatrix`](DiskMatrix.md) · [`GaborMatrix`](../f-h/GaborMatrix.md) · [`GaussianMatrix`](../f-h/GaussianMatrix.md) · [`ShenCastanMatrix`](../s-1/ShenCastanMatrix.md)
<!-- END GENERATED -->

Build the diamond-shaped kernel of radius `r`.

## Details

- `DiamondMatrix(r, w?)` returns a 0/1 matrix of width `w` (default `2r+1`) with 1 where `|i-c1|/r1 + |j-c2|/r2 <= 1` around the center `(c1, c2)`.
- `r` is a radius or `[r1, r2]` pair; a zero radius degenerates to a row or column cross.

## Options

- `w` — canvas size: a positive integer or `[w1, w2]`. Default `2r+1` per axis.

## Examples

### Basic Examples

```ts
DiamondMatrix(1); // => [[0, 1, 0], [1, 1, 1], [0, 1, 0]]
```

### Scope

```ts
DiamondMatrix(2); // => [[0, 0, 1, 0, 0], [0, 1, 1, 1, 0], [1, 1, 1, 1, 1], [0, 1, 1, 1, 0], [0, 0, 1, 0, 0]]
```

## See Also

[`CrossMatrix`](../c-1/CrossMatrix.md), [`DiskMatrix`](DiskMatrix.md), [`BoxMatrix`](../a-b/BoxMatrix.md), and [`GaussianMatrix`](../f-h/GaussianMatrix.md) build the other neighborhood kernels.
