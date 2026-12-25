# hough

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/hough-lines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/hough-lines.ts)

**Surfaces:** functions export

**Usage**

```ts
hough(bw: Image2D, options: HoughOptions = {}): HoughResult
```

**See Also:** [`houghlines`](houghlines.md) · [`houghpeaks`](houghpeaks.md)
<!-- END GENERATED -->

Hough transform of a binary image (MATLAB `hough`).

## Details

- `hough(bw, options?)` accumulates, for every true pixel, the line-normal parameters `rho = x cos(theta) + y sin(theta)` over `theta` (default every degree in `[-90, 90)`); the result is `{ H, theta, rho }` with `H` one column per angle.
- `options.rhoResolution` (default `1`) sets the detector bin size; angles outside `[-90, 90)` throw.

## Examples

### Basic Examples

Four pixels of one column all vote in the `theta = 0`, `rho = 0` bin.

```ts
hough(
  [
    [1, 0],
    [1, 0],
    [1, 0],
    [1, 0],
  ],
  { theta: [0] }
).H[4][0]; // => 4
```

## See Also

[`houghpeaks`](houghpeaks.md) reads the accumulator, and [`houghlines`](houghlines.md) turns peaks into segments.
