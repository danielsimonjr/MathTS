# imregionalmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imregionalmin(image: NDImage, conn: ImageConnectivity = 'maximal'): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-3/imextendedmax.md) · [`imextendedmin`](../i-4/imextendedmin.md) · [`imfill`](../i-4/imfill.md) · [`imhmax`](../i-4/imhmax.md) · [`imhmin`](../i-4/imhmin.md) · [`imimposemin`](../i-4/imimposemin.md) · [`imkeepborder`](../i-4/imkeepborder.md)
<!-- END GENERATED -->

Regional minima: connected plateaus with no lower neighbour (MATLAB `imregionalmin`).

## Details

- `imregionalmin(image, conn?)` returns a `0`/`1` array marking every connected plateau with no lower neighbor under `'maximal'` (default) or `'minimal'` connectivity; the border counts as `+Infinity`.
- The output is the negation of the input's [`imregionalmax`](imregionalmax.md) run.

## Examples

### Basic Examples

The single `3` is the only strict minimum.

```ts
imregionalmin([
  [9, 3, 9],
  [1, 9, 1],
]); // => [[0,0,0],[1,0,1]]
```

## See Also

[`imregionalmax`](imregionalmax.md) is the dual, and [`imextendedmin`](../i-4/imextendedmin.md) filters by depth instead.
