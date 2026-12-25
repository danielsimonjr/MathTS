# ShenCastanMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/image-kernels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/image-kernels.ts)

**Surfaces:** functions export

**Usage**

```ts
ShenCastanMatrix(spec: ScaleKernelSpec, derivatives?: number | readonly [number, number], options?: ShenCastanMatrixOptions): number[][]
```

**See Also:** [`BoxMatrix`](../a-b/BoxMatrix.md) · [`CrossMatrix`](../c-1/CrossMatrix.md) · [`DiamondMatrix`](../d/DiamondMatrix.md) · [`DiskMatrix`](../d/DiskMatrix.md) · [`GaborMatrix`](../f-h/GaborMatrix.md) · [`GaussianMatrix`](../f-h/GaussianMatrix.md)
<!-- END GENERATED -->

Build the Shen-Castan IIR-smoothing kernel (with optional derivatives).

## Details

- `ShenCastanMatrix(spec, derivatives?, options?)` returns the outer product of two 1-D Shen-Castan IIR-smoothing kernels of the radius and sigma per axis; the `derivatives` argument (a number or `[d1, d2]`) adds derivative orders.
- `spec` is a radius number (sigma then defaults to half the radius), an `[r, sigma]` pair, or an `[[r1, r2], [s1, s2]]` pair, and `standardized: true` (default) normalizes the sample sum.

## Options

- `derivatives` — derivative order per axis (default 0).
- `options.standardized` — sample-sum normalization when `true` (default `true`).

## Examples

### Basic Examples

```ts
typeof ShenCastanMatrix([1, 1]); // => 'object'
```

## See Also

[`GaussianMatrix`](../f-h/GaussianMatrix.md) is the FIR alternative and [`GaborMatrix`](../f-h/GaborMatrix.md) multiplies in a plane wave.
