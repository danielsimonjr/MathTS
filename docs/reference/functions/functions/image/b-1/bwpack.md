# bwpack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/binary-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/binary-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
bwpack(bw: Image2D): number[][]
```

**See Also:** [`bwperim`](bwperim.md) · [`bwulterode`](../b-2/bwulterode.md) · [`bwunpack`](../b-2/bwunpack.md)
<!-- END GENERATED -->

Packs a binary image 32 rows per integer (MATLAB `bwpack`).

## Details

- `bwpack(bw)` encodes every 32 consecutive rows of a binary 2-D image into one column integer of bits (row `r % 32` sets bit `r % 32`), so the output is `ceil(rows / 32) x cols`.
- [`bwunpack`](../b-2/bwunpack.md) is its exact inverse for a given height `m`.

## Examples

### Basic Examples

Four set bits at rows 0, 1 and 2 form one integer.

```ts
bwpack([
  [1, 0],
  [0, 1],
  [1, 1],
]); // => [[5,6]]
```

## See Also

[`bwunpack`](../b-2/bwunpack.md) unpacks the packed image.
