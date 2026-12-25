# bwskel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/thinning-3d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/thinning-3d.ts)

**Surfaces:** functions export

**Usage**

```ts
bwskel(bw: NDImage, options: BwskelOptions = {}): NDImage
```

**See Also:** [`bwmorph3`](../b-1/bwmorph3.md)
<!-- END GENERATED -->

3-D (and 2-D) skeletonization (Lee thinning) of a binary array (MATLAB `bwskel`).

## Details

- `bwskel(bw, options?)` thins the foreground by Lee's 3-D algorithm over 26-connectivity until stable; on a 2-D array it runs the corresponding 2-D thinning.
- `options.minBranchLength` (non-negative integer, default `0`) prunes branches shorter than the length.
- An empty input returns empty; `bwskel` keeps endpoints.

## Examples

### Basic Examples

A 3x5 block thins to its centre line.

```ts
bwskel([
  [1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1],
]); // => [[0,0,0,0,0],[1,1,1,1,1],[0,0,0,0,0]]
```

## See Also

[`bwmorph3`](../b-1/bwmorph3.md) cleans and prunes after, and [`bwmorph`](../b-1/bwmorph.md) uses `'skel'` on 2-D images.
