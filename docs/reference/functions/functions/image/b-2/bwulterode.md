# bwulterode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/binary-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/binary-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
bwulterode(bw: NDImage, method: BwdistMethod = 'euclidean', conn: ImageConnectivity = 'maximal'): NDImage
```

**See Also:** [`bwpack`](../b-1/bwpack.md) · [`bwperim`](../b-1/bwperim.md) · [`bwunpack`](bwunpack.md)
<!-- END GENERATED -->

Ultimate erosion: the regional maxima of the distance transform (MATLAB `bwulterode`).

## Details

- `bwulterode(bw, method?, conn?)` computes the distance of every true pixel to the complement, then keeps its regional maxima — the last cells repeated erosion leaves of each object.
- `method` is `'euclidean'` (default), `'cityblock'`, `'chessboard'`, or `'quasi-euclidean'` (chamfer relaxations over the connectivity box); `conn` selects the maxima connectivity.

## Examples

### Basic Examples

A 3-run segment leaves exactly its middle.

```ts
bwulterode([0, 1, 1, 1, 0]); // => [0,0,1,0,0]
```

## See Also

[`bwperim`](../b-1/bwperim.md) reads the outline, and [`distanceTransformEdt`](../d-e/distanceTransformEdt.md) exposes the full distance map.
