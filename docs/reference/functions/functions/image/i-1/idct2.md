# idct2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/dct2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/dct2d.ts)

**Surfaces:** functions export

**Usage**

```ts
idct2(coefficients: Image2D, size?: readonly [number, number]): number[][]
```

**See Also:** [`dct2`](../d-e/dct2.md) · [`dctmtx`](../d-e/dctmtx.md)
<!-- END GENERATED -->

Inverse 2-D orthonormal DCT (type 3) (MATLAB `idct2`).

## Details

- `idct2(coefficients, size?)` computes the type-3 cosine transform, the exact inverse of [`dct2`](../d-e/dct2.md); `size` cuts or zero-pads the coefficient array to `[rows, cols]` first.

## Examples

### Basic Examples

The inverse undoes the forward transform to float rounding.

```ts
idct2(
  dct2([
    [1, 2],
    [3, 4],
  ])
); // => [[1,2],[3,4]]
```

## See Also

[`dct2`](../d-e/dct2.md) is the forward transform.
