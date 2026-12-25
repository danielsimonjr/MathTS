# dctn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/dct-dst.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/dct-dst.ts)

**Surfaces:** functions export

**Usage**

```ts
dctn(x: number[], typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): number[]
dctn(x: number[][], typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): number[][]
dctn(x: unknown, typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): unknown
dctn(x: unknown, typeOrOpts?: DctType | DctnOptions, sOrOpts?: readonly number[] | DctnOptions, axes?: readonly number[], norm?: FftNorm): unknown
```

**See Also:** [`dstn`](../d-2/dstn.md) · [`idctn`](../i-1/idctn.md) · [`idstn`](../i-1/idstn.md)
<!-- END GENERATED -->

N-D discrete cosine transform.

## Details

- `dctn(x, type?, norm?, axes?)` transforms along all axes (or the given ones) with the type 1 to 4 and `norm` backward/ortho/forward scaling, matching `scipy.fft.dctn` with the defaults of type 2 and `'backward'`.

## Examples

### Basic Examples

```ts
dctn([
  [1, 2],
  [3, 4],
]); // => [[40, -5.656854249492378], [-11.313708498984756, 0]]
```

### Properties & Relations

```ts
idctn(
  dctn([
    [1, 2],
    [3, 4],
  ])
); // => [[1, 2], [3, 4]]
```

## See Also

[`idctn`](../i-1/idctn.md) inverts it, and [`dstn`](../d-2/dstn.md) is the sine version.
