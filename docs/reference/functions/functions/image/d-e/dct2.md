# dct2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/dct2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/dct2d.ts)

**Surfaces:** functions export

**Usage**

```ts
dct2(image: Image2D, size?: readonly [number, number]): number[][]
```

**See Also:** [`dctmtx`](dctmtx.md) · [`idct2`](../i-1/idct2.md)
<!-- END GENERATED -->

2-D orthonormal DCT (type 2) of an image (MATLAB `dct2`).

## Details

- `dct2(image, size?)` computes the orthonormal type-2 cosine transform over both axes; `size` cuts or zero-pads the input to `[rows, cols]` first.
- A constant image puts all energy in the DC corner.

## Examples

### Basic Examples

Constant energy at DC.

```ts
dct2([
  [5, 5],
  [5, 5],
]); // => [[10,0],[0,0]]
```

### Properties & Relations

[`idct2`](../i-1/idct2.md) inverts the transform to float rounding.

```ts
idct2(
  dct2([
    [1, 2],
    [3, 4],
  ])
); // => [[1,2],[3,4]]
```

## See Also

[`dctmtx`](dctmtx.md) builds the 1-D transform matrix, and [`idct2`](../i-1/idct2.md) is the inverse.
