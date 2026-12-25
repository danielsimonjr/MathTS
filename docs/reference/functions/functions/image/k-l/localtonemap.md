# localtonemap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/tone-dehaze.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/tone-dehaze.ts)

**Surfaces:** functions export

**Usage**

```ts
localtonemap(hdr: Image2D, options?: LocaltonemapOptions): Image2D
localtonemap(hdr: Image3D, options?: LocaltonemapOptions): Image3D
localtonemap(hdr: Image2D | Image3D, options: LocaltonemapOptions = {}): Image2D | Image3D
```

**See Also:** [`imlocalbrighten`](../i-4/imlocalbrighten.md) · [`imreducehaze`](../i-4/imreducehaze.md) · [`localcontrast`](localcontrast.md) · [`locallapfilt`](locallapfilt.md)
<!-- END GENERATED -->

Local HDR tone mapping to an LDR `[0, 1]` image, color-preserving (MATLAB `localtonemap`).

## Details

- `localtonemap(hdr, options?)` compresses the dynamic range via a log-space edge-aware filter, with optional local contrast enhancement that preserves color ratios.
- Options: `rangeCompression` in `[0, 1]` (default `0.5`: mid compression; higher compresses less), `enhanceContrast` in `[-1, 1]` (default `0`).
- A constant HDR image maps to its (normalized) value, whatever the compression.
- Works on 2-D grayscale and `H x W x 3` color.

## Examples

### Basic Examples

```ts
localtonemap([[0.5, 0.5]]); // => [[0.5,0.5]]
```

### Properties & Relations

The output is always a positive LDR image in `[0, 1]`.

## See Also

[`locallapfilt`](locallapfilt.md) is the edge-aware filter inside, and [`imadjust`](../i-1/imadjust.md) is a global alternative.
