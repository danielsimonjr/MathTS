# houghpeaks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/hough-lines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/hough-lines.ts)

**Surfaces:** functions export

**Usage**

```ts
houghpeaks(H: Image2D, numPeaks: number = 1, options: HoughPeaksOptions = {}): [number, number][]
```

**See Also:** [`hough`](hough.md) · [`houghlines`](houghlines.md)
<!-- END GENERATED -->

Peak extraction from a Hough accumulator (MATLAB `houghpeaks`).

## Details

- `houghpeaks(H, numPeaks?, options?)` returns up to `numPeaks` `[rhoIndex, thetaIndex]` pairs, the highest accumulator cells that are local maxima inside `options.nhoodSize` suppression windows and above `options.threshold`.
- Repeated peaks suppress their neighborhood before the next pick.

## Examples

### Basic Examples

The single dominant cell of the accumulator.

```ts
houghpeaks(
  [
    [0, 3],
    [2, 0],
  ],
  1
); // => [[0,1]]
```

## See Also

[`hough`](hough.md) builds the accumulator, and [`houghlines`](houghlines.md) consumes the peaks.
