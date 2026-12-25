# bwlookup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/lut.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/lut.ts)

**Surfaces:** functions export

**Usage**

```ts
bwlookup(bw: Image2D, lut: readonly number[]): number[][]
```

**See Also:** [`applylut`](../a/applylut.md) · [`makelut`](../m/makelut.md)
<!-- END GENERATED -->

Filters a binary image with a lookup table (MATLAB `bwlookup`).

## Details

- `bwlookup(bw, lut)` reads each 2x2 or 3x3 binary neighborhood, computes its table index, and writes `lut[index]`; for a 2x2 table the reference element is the upper-left neighborhood cell, for 3x3 the centre.
- `lut` must have exactly 16 (2x2) or 512 (3x3) entries, as [`makelut`](../m/makelut.md) returns; cells outside the image count `0`.

## Examples

### Basic Examples

```ts
bwlookup(
  [
    [1, 1],
    [0, 1],
  ],
  makelut(function (x) {
    return x[0][0] + x[1][1];
  }, 2)
); // => [[2,1],[0,1]]
```

## See Also

[`applylut`](../a/applylut.md) is the older name, and [`makelut`](../m/makelut.md) builds the table.
