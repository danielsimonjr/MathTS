# bwunpack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/binary-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/binary-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
bwunpack(packed: Image2D, m?: number): number[][]
```

**See Also:** [`bwpack`](../b-1/bwpack.md) · [`bwperim`](../b-1/bwperim.md) · [`bwulterode`](bwulterode.md)
<!-- END GENERATED -->

Unpacks an image that [`bwpack`](../b-1/bwpack.md) packed (MATLAB `bwunpack`).

## Details

- `bwunpack(packed, m?)` spreads each column integer's bits back into 32 rows (or the first `m` rows when `m` is given); each entry must be a 32-bit unsigned integer.
- Without `m` the output height is `32 * rows`; `m` beyond that throws.

## Examples

### Basic Examples

The round trip is exact.

```ts
bwunpack(
  bwpack([
    [1, 0],
    [0, 1],
    [1, 1],
  ]),
  3
); // => [[1,0],[0,1],[1,1]]
```

## See Also

[`bwpack`](../b-1/bwpack.md) is the forward packing.
