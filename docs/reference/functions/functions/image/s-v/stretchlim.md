# stretchlim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/contrast.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/contrast.ts)

**Surfaces:** functions export

**Usage**

```ts
stretchlim(image: Image2D, tol?: number | readonly [number, number]): [number, number]
stretchlim(image: Image3D, tol?: number | readonly [number, number]): [number[], number[]]
stretchlim(image: NDImage, tol: number | readonly [number, number] = [0.01, 0.99]): [number, number] | [number[], number[]]
```

**See Also:** [`decorrstretch`](../d-e/decorrstretch.md) · [`imadjust`](../i-1/imadjust.md) · [`imadjustn`](../i-1/imadjustn.md) · [`imflatfield`](../i-4/imflatfield.md) · [`imsharpen`](../i-5/imsharpen.md)
<!-- END GENERATED -->

Finds `[low, high]` intensity limits for contrast stretching, from tail quantiles (MATLAB `stretchlim`).

## Details

- `stretchlim(image, tol?)` quantizes the image to a 256-bin histogram on `[0, 1]` and returns the bins where the cumulative fraction first passes `tol[0]` and `tol[1]` (default `[0.01, 0.99]`: saturate 1% at each end).
- A scalar `tol` is read as `[tol, 1 - tol]` and must lie in `[0, 0.5)`.
- An `H x W x 3` RGB image returns per-channel limits `[[lowR, lowG, lowB], [highR, highG, highB]]`; other shapes return a single `[low, high]` pair.
- Values outside `[0, 1]` are clamped into the histogram; an empty image throws, and degenerate histograms (all mass in one bin) fall back to `[0, 1]`.

## Examples

### Basic Examples

```ts
stretchlim([
  [0, 0.2, 0.5, 0.9, 1],
  [0.1, 0.3, 0.5, 0.7, 0.99],
]); // => [0,1]
```

### Options

A larger `tol` trims more of each tail.

```ts
stretchlim(
  [
    [0, 0.2, 0.5, 0.9, 1],
    [0.1, 0.3, 0.5, 0.7, 0.99],
  ],
  0.1
); // => [0.10196078431372549,0.9882352941176471]
```

### Scope

Per-channel limits for an RGB image.

```ts
stretchlim([
  [
    [0, 0.2, 0.5],
    [1, 0.4, 0.9],
  ],
]); // => [[0,0.2,0.5019607843137255],[1,0.4,0.9019607843137255]]
```

## See Also

[`stretchlim`](stretchlim.md)'s output feeds [`imadjust`](../i-1/imadjust.md) by default, and [`histeq`](../h/histeq.md) equalizes the whole histogram instead of trimming tails.
