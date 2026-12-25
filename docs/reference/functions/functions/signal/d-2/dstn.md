# dstn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/dct-dst.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/dct-dst.ts)

**Surfaces:** functions export

**Usage**

```ts
dstn(x: number[], typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): number[]
dstn(x: number[][], typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): number[][]
dstn(x: unknown, typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): unknown
dstn(x: unknown, typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): unknown
```

**See Also:** [`dctn`](../d-1/dctn.md) · [`idctn`](../i-1/idctn.md) · [`idstn`](../i-1/idstn.md)
<!-- END GENERATED -->

N-D discrete sine transform.

## Details

- `dstn(x, type?, norm?, axes?)` transforms along all axes (or the given ones) with the type 1 to 4 and `norm` backward/ortho/forward scaling, matching `scipy.fft.dstn` with the defaults of type 2 and `'backward'`.

## Examples

### Basic Examples

```ts
dstn([1, 2, 3, 4]).length; // => 4
```

### Properties & Relations

```ts
idstn(dstn([1, 2, 3, 4])); // => [1, 2, 3, 4]
```

## See Also

[`dctn`](../d-1/dctn.md) is the cosine version.
