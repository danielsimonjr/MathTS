# locallapfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/tone-dehaze.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/tone-dehaze.ts)

**Surfaces:** functions export

**Usage**

```ts
locallapfilt(image: Image2D, sigma: number, alpha: number, beta?: number, options?: LocallapfiltOptions): Image2D
locallapfilt(image: Image3D, sigma: number, alpha: number, beta?: number, options?: LocallapfiltOptions): Image3D
locallapfilt(image: Image2D | Image3D, sigma: number, alpha: number, beta: number = 1, options: LocallapfiltOptions = {}): Image2D | Image3D
```

**See Also:** [`imlocalbrighten`](../i-4/imlocalbrighten.md) · [`imreducehaze`](../i-4/imreducehaze.md) · [`localcontrast`](localcontrast.md) · [`localtonemap`](localtonemap.md)
<!-- END GENERATED -->

Fast edge-aware Local Laplacian Filtering (Paris, Hasinoff & Kautz 2011, MATLAB `locallapfilt`).

## Details

- `locallapfilt(image, sigma, alpha, beta?, options?)` computes a Laplacian pyramid, remaps each level against per-intensity reference levels, and collapses it, so large edges are preserved while detail is remapped.
- `sigma > 0` is the edge amplitude separating details from edges; `alpha < 1` enhances local details, `alpha > 1` smooths them, and `alpha = 1` leaves details unchanged.
- `beta < 1` compresses dynamic range, `beta > 1` expands it, and the default `1` preserves it.
- `options.numIntensityLevels` discretizes the intensity axis for the fast Aubry et al. pyramid (default `32`).
- Works on 2-D grayscale and `H x W x 3` color; a non-positive `sigma` or `alpha` throws.

## Examples

### Basic Examples

With `alpha = beta = 1` the filter is the identity on a smooth ramp.

```ts
locallapfilt([[0, 0.5, 1]], 1, 1, 1); // => [[0,0.5,1]]
```

### Scope

`alpha` and `beta` only affect pixels whose neighborhood contrast is below `sigma`.

## See Also

[`localcontrast`](localcontrast.md) is the related edge-aware contrast tool, and [`imguidedfilter`](../i-4/imguidedfilter.md) is another edge-preserving filter.
