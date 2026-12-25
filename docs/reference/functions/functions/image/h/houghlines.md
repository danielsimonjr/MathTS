# houghlines

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/hough-lines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/hough-lines.ts)

**Surfaces:** functions export

**Usage**

```ts
houghlines(bw: Image2D, theta: readonly number[], rho: readonly number[], peaks: readonly (readonly [number, number])[], options: HoughLinesOptions = {}): HoughLine[]
```

**See Also:** [`hough`](hough.md) · [`houghpeaks`](houghpeaks.md)
<!-- END GENERATED -->

Line segments from Hough peaks (MATLAB `houghlines`).

## Details

- `houghlines(bw, theta, rho, peaks, options?)` traces, for each `[rhoIndex, thetaIndex]` peak, the collinear true pixels (within `options.fillGap`, default `20`) and keeps segments of at least `options.minLength` (default `40`) pixels.
- Each peak must fall inside the accumulator; the returned records carry `point1`, `point2`, `theta`, and `rho`.

## Examples

### Basic Examples

A vertical line through one column.

```ts
const bw = [
  [1, 0],
  [1, 0],
  [1, 0],
  [1, 0],
];
houghlines(bw, [0], [-4, -3, -2, -1, 0, 1, 2, 3, 4], [[4, 0]], { minLength: 1, fillGap: 1 }).length; // => 1
```

## See Also

[`hough`](hough.md) and [`houghpeaks`](houghpeaks.md) produce the inputs.
