# imregionalmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imregionalmax(image: NDImage, conn: ImageConnectivity = 'maximal'): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-3/imextendedmax.md) · [`imextendedmin`](../i-4/imextendedmin.md) · [`imfill`](../i-4/imfill.md) · [`imhmax`](../i-4/imhmax.md) · [`imhmin`](../i-4/imhmin.md) · [`imimposemin`](../i-4/imimposemin.md) · [`imkeepborder`](../i-4/imkeepborder.md)
<!-- END GENERATED -->

Regional maxima: connected plateaus with no higher neighbour (MATLAB `imregionalmax`).

## Details

- `imregionalmax(image, conn?)` returns a `0`/`1` array marking every connected plateau that has no higher neighbor in the connectivity `'maximal'` (default) or `'minimal'`.
- The border counts as `-Infinity`, so a plateau touching nothing higher at the border is still a maximum.

## Examples

### Basic Examples

The single `3` is the only strict maximum.

```ts
imregionalmax([
  [0, 3, 0],
  [1, 0, 1],
]); // => [[0,1,0],[0,0,0]]
```

## See Also

[`imregionalmin`](imregionalmin.md) is the dual, and [`imextendedmax`](../i-3/imextendedmax.md) filters by depth instead of connectivity.
