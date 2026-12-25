# makelut

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/lut.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/lut.ts)

**Surfaces:** functions export

**Usage**

```ts
makelut(fun: (neighborhood: number[][]) => number | boolean, n: 2 | 3): number[]
```

**See Also:** [`applylut`](../a/applylut.md) · [`bwlookup`](../b-1/bwlookup.md)
<!-- END GENERATED -->

Creates a lookup table for a binary neighborhood function (MATLAB `makelut`).

## Details

- `makelut(fun, n)` evaluates `fun` on each of the `2^(n * n)` binary `n x n` neighborhoods (`n` is 2 or 3) and returns the `16` or `512` entry table.
- `fun` may return a number or a boolean (converted to 0/1); table index `code` lays the neighborhood as `1 + (i + n * j) bit`, the same order [`bwlookup`](../b-1/bwlookup.md) reads.

## Examples

### Basic Examples

The diagonal sum over each 2x2 neighborhood.

```ts
makelut(function (x) {
  return x[0][0] + x[1][1];
}, 2); // => [0,1,0,1,0,1,0,1,1,2,1,2,1,2,1,2]
```

## See Also

[`bwlookup`](../b-1/bwlookup.md) applies the table, and [`applylut`](../a/applylut.md) is its older name.
