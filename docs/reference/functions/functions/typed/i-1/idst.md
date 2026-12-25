# idst

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
idst(x: number[], typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[]
idst(x: number[][], typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[][]
idst(x: VectorMatrix, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): OutputMatrix
idst(x: ScientificVector, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[]
idst(x: unknown, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): unknown
```

**See Also:** [`dct`](../d-1/dct.md) · [`dst`](../d-1/dst.md) · [`dwt`](../d-2/dwt.md) · [`idct`](idct.md)
<!-- END GENERATED -->

Inverse DST, default orthonormal Type III.

## Details

- `x` — Spectrum input.

## Examples

### Basic Examples

```ts
idst([1, 2, 3]); // => [3.5545126604058357, -0.9155542266411508, 0.7260855356596456]
```

## See Also

[[`dst`](../d-1/dst.md)](../d-1/dst.md).
