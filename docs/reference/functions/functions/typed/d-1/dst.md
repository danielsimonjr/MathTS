# dst

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dst(x: number[], typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[]
dst(x: number[][], typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[][]
dst(x: VectorMatrix, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): OutputMatrix
dst(x: ScientificVector, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[]
dst(x: unknown, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): unknown
```

**See Also:** [`dct`](dct.md) · [`dwt`](../d-2/dwt.md) · [`idct`](../i-1/idct.md) · [`idst`](../i-1/idst.md)
<!-- END GENERATED -->

Discrete Sine Transform, Types I-IV, default orthonormal Type II.

## Details

- `x` — Input; options match SciPy [`dst`](dst.md).

## Examples

### Basic Examples

```ts
dst([1, 2, 3]); // => [3.2659863237109055, -1.4142135623730951, 1.1547005383792517]
```

## See Also

[[`idst`](../i-1/idst.md)](../i-1/idst.md) inverts.
