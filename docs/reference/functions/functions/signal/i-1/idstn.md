# idstn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/dct-dst.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/dct-dst.ts)

**Surfaces:** functions export

**Usage**

```ts
idstn(x: number[], typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): number[]
idstn(x: number[][], typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): number[][]
idstn(x: unknown, typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): unknown
idstn(x: unknown, typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): unknown
```

**See Also:** [`dctn`](../d-1/dctn.md) · [`dstn`](../d-2/dstn.md) · [`idctn`](idctn.md)
<!-- END GENERATED -->

N-D inverse discrete sine transform.

## Details

- `idstn(x, type?, norm?, axes?)` inverts `dstn` with the same type and normalization, matching `scipy.fft.idstn` with the defaults of type 2 and `'backward'`.

## Examples

### Basic Examples

```ts
idstn(dstn([1, 2, 3, 4])); // => [1, 2, 3, 4]
```

## See Also

[`dstn`](../d-2/dstn.md) is the forward transform.
