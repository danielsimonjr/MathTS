# wavescale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/wavelet-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/wavelet-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
wavescale(image: Image2D, n: number, min: number, max: number, options: Wave2dOptions = {}): number[][]
```

**See Also:** [`iwave2d`](../i-5/iwave2d.md) · [`wave2d`](wave2d.md)
<!-- END GENERATED -->

Wavelet coefficients arranged for display (Mathcad `wavescale`).

## Details

- `wavescale(image, n, min, max, options?)` runs [`wave2d`](wave2d.md) and rescales every sub-image into `[min, max]` so the whole coefficient image displays on one range; `max >= min`.
- `options.wavelet` selects the bank.

## Examples

### Basic Examples

One displayed level keeps the image shape.

```ts
wavescale(
  [
    [1, 2],
    [3, 4],
  ],
  1,
  0,
  1
).length; // => 2
```

## See Also

[`wave2d`](wave2d.md) gives the raw coefficients.
