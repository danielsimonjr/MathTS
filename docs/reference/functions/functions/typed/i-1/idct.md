# idct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
idct(x: number[], typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[]
idct(x: number[][], typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[][]
idct(x: VectorMatrix, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): OutputMatrix
idct(x: ScientificVector, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[]
idct(x: unknown, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): unknown
```

**See Also:** [`dct`](../d-1/dct.md) · [`dst`](../d-1/dst.md) · [`dwt`](../d-2/dwt.md) · [`idst`](idst.md)
<!-- END GENERATED -->

Inverse DCT (Types I-IV), default orthonormal Type III.

## Details

- `x` — Spectrum input; pass the same `type` and [`norm`](../../../arithmetic/arith-dispatch/m-s/norm.md) as the forward transform.

## Examples

### Basic Examples

```ts
idct([1, 2, 3]); // => [3.2163087029543114, -1.8721394735935526, 0.3878815782081188]
```

## See Also

[[`dct`](../d-1/dct.md)](../d-1/dct.md).
