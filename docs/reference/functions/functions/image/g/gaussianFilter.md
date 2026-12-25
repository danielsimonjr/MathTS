# gaussianFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/gaussian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/gaussian.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussianFilter(input: NDImage, sigma: number | readonly number[], options: GaussianFilterOptions = {}): NDImage
```

**See Also:** [`gaussianFilter1d`](gaussianFilter1d.md) · [`imgaussfilt`](../i-4/imgaussfilt.md) · [`imgaussfilt3`](../i-4/imgaussfilt3.md)
<!-- END GENERATED -->

N-D Gaussian filter with optional derivative orders per axis (`scipy.ndimage.gaussian_filter` parity).

## Details

- `gaussianFilter(input, sigma, options?)` correlates a normalized Gaussian along each axis, with `order` selecting Gaussian-derivative order per axis (scalar or per-axis, default 0).
- Options: `mode` (default `'reflect'`), `cval`, `truncate` in sigmas (default `4.0`), per-axis integer `radius` (overrides `truncate`), and `axes` to filter a subset.
- `sigma = 0` on an axis leaves that axis alone.

## Examples

### Basic Examples

Sigma 0 is the identity.

```ts
gaussianFilter(
  [
    [1, 2],
    [3, 4],
  ],
  0
); // => [[1,2],[3,4]]
```

### Scope

A small sigma smooths a delta into the discrete kernel.

```ts
gaussianFilter(
  [
    [0, 0, 0],
    [0, 9, 0],
    [0, 0, 0],
  ],
  0.5,
  { mode: 'constant', cval: 0 }
); // => [[0.10198590168396218,0.7535795488428224,0.10198590168396218],[0.7535795488428224,5.568241561406464,0.7535795488428224],[0.10198590168396218,0.7535795488428224,0.10198590168396218]]
```

## See Also

[`gaussianFilter1d`](gaussianFilter1d.md) filters one axis with the same kernel family, and [`imgaussfilt`](../i-4/imgaussfilt.md) is the MATLAB surface.
