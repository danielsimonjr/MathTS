# GaborMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/image-kernels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/image-kernels.ts)

**Surfaces:** functions export

**Usage**

```ts
GaborMatrix(spec: ScaleKernelSpec, k: readonly [number, number], phi?: number, options?: GaborMatrixOptions): number[][]
```

**See Also:** [`BoxMatrix`](../a-b/BoxMatrix.md) · [`CrossMatrix`](../c-1/CrossMatrix.md) · [`DiamondMatrix`](../d/DiamondMatrix.md) · [`DiskMatrix`](../d/DiskMatrix.md) · [`GaussianMatrix`](GaussianMatrix.md) · [`ShenCastanMatrix`](../s-1/ShenCastanMatrix.md)
<!-- END GENERATED -->

Build the Gabor filter kernel of wave vector `k` and phase `phi`.

## Details

- `GaborMatrix(spec, k, phi?, options?)` returns the `(2r1+1) × (2r2+1)` kernel: a plane-wave factor `cos(k1·x1 + k2·x2 + phi)` times an anisotropic Gaussian envelope rotated along the wave direction, with the variance `s1` along `k` and `s2` across it.
- `spec` is a radius number (sigma then defaults to half the radius), an `[r, sigma]` pair, or an `[[r1, r2], [s1, s2]]` pair; `k` is a 2-element vector; `phi` is the phase (default `0`).
- With `standardized: true` (default) the kernel is normalized to make the sampled values act like the continuous one; the false value uses the `2·pi·s1·s2` continuous normalization.
- A zero radius gives the scalar `cos(phi)`.

## Options

- `options.standardized` — sample-sum normalization when `true` (default `true`).

## Examples

### Basic Examples

```ts
typeof GaborMatrix(2, [1, 0]); // => 'object'
```

### Scope

```ts
GaborMatrix(0, [1, 0], Math.PI); // => [[-1]]
```

## See Also

[`GaussianMatrix`](GaussianMatrix.md) drops the wave factor, and [`ShenCastanMatrix`](../s-1/ShenCastanMatrix.md) runs the IIR-smoothing alternative.
