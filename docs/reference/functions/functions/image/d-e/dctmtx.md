# dctmtx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/dct2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/dct2d.ts)

**Surfaces:** functions export

**Usage**

```ts
dctmtx(n: number): number[][]
```

**See Also:** [`dct2`](dct2.md) · [`idct2`](../i-1/idct2.md)
<!-- END GENERATED -->

Orthonormal DCT matrix (MATLAB `dctmtx`).

## Details

- `dctmtx(n)` returns the `n x n` orthonormal cosine-transform matrix, so `D * A * D'` equals `dct2(A)` for a square image `A`.
- Row 0 carries `1 / sqrt(n)`; later rows are `sqrt(2 / n)` scaled cosines.

## Examples

### Basic Examples

The 2x2 matrix carries the DC row and one cosine row.

```ts
dctmtx(2); // => [[0.7071067811865475,0.7071067811865475],[0.7071067811865476,-0.7071067811865475]]
```

## See Also

[`dct2`](dct2.md) is the transform itself.
