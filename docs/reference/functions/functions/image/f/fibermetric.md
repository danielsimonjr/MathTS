# fibermetric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
fibermetric(image: Image2D, thickness: number | readonly number[] = [4, 6, 8, 10, 12, 14], options: FibermetricOptions = {}): Image2D
```

**See Also:** [`maxhessiannorm`](../m/maxhessiannorm.md) · [`sobel`](../s-v/sobel.md)
<!-- END GENERATED -->

Multi-scale Frangi vesselness filter for elongated (tubular) structures (MATLAB `fibermetric`).

## Details

- `fibermetric(image, thickness?, options?)` evaluates the scale-normalized Hessian at `sigma = thickness / 4` for each given width, computes the Frangi blobness/structureness response, keeps the maximum across scales, and normalizes to `[0, 1]`.
- `thickness` defaults to `[4, 6, 8, 10, 12, 14]` and must be positive; `objectPolarity` is `'bright'` (default) or `'dark'`; `structureSensitivity` controls background suppression and defaults to `0.01 * maxhessiannorm(image)`.
- Output values lie in `[0, 1]`, higher for likely tubes.

## Examples

### Basic Examples

Two bright lines of width 1 on a dark field respond, background is suppressed.

```ts
fibermetric([[0.05, 1, 0.05, 1, 0.05]], [2], { structureSensitivity: 1 }); // => [[0,0.23929458257219893,0,0.23929458257219893,0]]
```

## See Also

[`maxhessiannorm`](../m/maxhessiannorm.md) measures the Hessian scale this filter thresholds against.
