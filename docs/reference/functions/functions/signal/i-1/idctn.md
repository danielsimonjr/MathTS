# idctn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/dct-dst.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/dct-dst.ts)

**Surfaces:** functions export

**Usage**

```ts
idctn(x: number[], typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): number[]
idctn(x: number[][], typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): number[][]
idctn(x: unknown, typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): unknown
idctn(x: unknown, typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): unknown
```

**See Also:** [`dctn`](../d-1/dctn.md) · [`dstn`](../d-2/dstn.md) · [`idstn`](idstn.md)
<!-- END GENERATED -->

N-D inverse discrete cosine transform.

## Details

- `idctn(x, type?, norm?, axes?)` inverts `dctn` with the same type and normalization, matching `scipy.fft.idctn` with the defaults of type 2 and `'backward'`.

## Examples

### Basic Examples

```ts
idctn(
  dctn([
    [1, 2],
    [3, 4],
  ])
); // => [[1, 2], [3, 4]]
```

## See Also

[`dctn`](../d-1/dctn.md) is the forward transform.
