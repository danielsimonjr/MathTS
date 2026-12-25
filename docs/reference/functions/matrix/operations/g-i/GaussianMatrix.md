# GaussianMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/image-kernels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/image-kernels.ts)

**Surfaces:** functions export

**Usage**

```ts
GaussianMatrix(spec: ScaleKernelSpec, derivatives?: number | readonly [number, number], options?: GaussianMatrixOptions): number[][]
```

**See Also:** [`BoxMatrix`](../a-b/BoxMatrix.md) · [`CrossMatrix`](../c-1/CrossMatrix.md) · [`DiamondMatrix`](../d/DiamondMatrix.md) · [`DiskMatrix`](../d/DiskMatrix.md) · [`GaborMatrix`](GaborMatrix.md) · [`ShenCastanMatrix`](../s-1/ShenCastanMatrix.md)
<!-- END GENERATED -->

Build the Gaussian smoothing kernel (with optional derivatives).

## Details

- `GaussianMatrix(spec, derivatives?, options?)` returns the outer product of two 1-D Gaussian kernels of the radius and sigma per axis; the `derivatives` argument (a number or `[d1, d2]`) adds derivative orders.
- `spec` is a radius number (sigma then defaults to half the radius), an `[r, sigma]` pair, or an `[[r1, r2], [s1, s2]]` pair.
- `method: 'Bessel'` (default) or `'Gaussian'` picks the discrete derivative kernel construction, and `standardized: true` (default) normalizes the sample sum of the plain kernel to 1.

## Options

- `derivatives` — derivative order per axis (default 0).
- `options.method` — `'Bessel'` (default) or `'Gaussian'`.
- `options.standardized` — sample-sum normalization when `true` (default `true`).

## Examples

### Basic Examples

```ts
GaussianMatrix([1, 1])[1]; // => [0.12459889144403088, 0.2791256546140886, 0.12459889144403088]
```

## See Also

[`GaborMatrix`](GaborMatrix.md) multiplies in a plane wave, and [`BoxMatrix`](../a-b/BoxMatrix.md) is the plain unweighted kernel.
