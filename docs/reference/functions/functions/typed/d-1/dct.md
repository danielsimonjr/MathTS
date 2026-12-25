# dct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dct(x: number[], typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[]
dct(x: number[][], typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[][]
dct(x: VectorMatrix, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): OutputMatrix
dct(x: ScientificVector, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): number[]
dct(x: unknown, typeOrOpts?: DctType | DctOptions, nOrOpts?: number | DctOptions, axis?: number, norm?: FftNorm): unknown
```

**See Also:** [`dst`](dst.md) · [`dwt`](../d-2/dwt.md) · [`idct`](../i-1/idct.md) · [`idst`](../i-1/idst.md)
<!-- END GENERATED -->

Discrete Cosine Transform, Types I-IV with SciPy normalizations.

## Details

- `x` — 1-D or N-D input.
- `typeOrOpts` — Type number or options `{ type, n, axis, norm }`; the default is orthonormal Type II.

## Examples

### Basic Examples

```ts
dct([1, 2, 3]); // => [3.464101615137755, -1.4142135623730943, -1.4503892858778864e-15]
```

## See Also

[[`idct`](../i-1/idct.md)](../i-1/idct.md) inverts, [[`dst`](dst.md)](dst.md) is the sine twin.
