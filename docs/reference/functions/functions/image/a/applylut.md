# applylut

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/lut.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/lut.ts)

**Surfaces:** functions export

**Usage**

```ts
applylut(bw: Image2D, lut: readonly number[]): number[][]
```

**See Also:** [`bwlookup`](../b-1/bwlookup.md) · [`makelut`](../m/makelut.md)
<!-- END GENERATED -->

Filters a binary image with a lookup table (MATLAB `applylut`, the older name of [`bwlookup`](../b-1/bwlookup.md)).

## Details

- `applylut(bw, lut)` reads each 2x2 or 3x3 binary neighborhood, computes its table index, and writes `lut[index]`; the neighbourhood centre is offset for 2x2 tables (upper-left reference).
- `lut` must have exactly 16 (2x2) or 512 (3x3) entries, as [`makelut`](../m/makelut.md) returns; out-of-image cells read 0.

## Examples

### Basic Examples

The identity table indexed by the neighborhood code.

```ts
applylut(
  [
    [0, 1],
    [1, 0],
  ],
  makelut(function (x) {
    return x[0][0] + x[1][1];
  }, 2)
); // => [[0,1],[1,0]]
```

## See Also

[`bwlookup`](../b-1/bwlookup.md) is the current name, and [`makelut`](../m/makelut.md) builds the table.
