# medfilt1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
medfilt1(x: RealSeq, n: number = 3, opts?: Medfilt1Options): number[]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt2d`](medfilt2d.md) · [`multirate`](multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md) · [`savgolFilter`](../s-1/savgolFilter.md)
<!-- END GENERATED -->

1-D median filter.

## Details

- `medfilt1(x, n?, opts?)` slides a window of `n` samples and outputs the median, matching MATLAB `medfilt1`.
- An even `n` averages the two middle elements of the window; edges are zero-padded or, with `{ endcorrection: 'truncate' }`, the window shrinks.

## Examples

### Basic Examples

```ts
medfilt1([1, 50, 2, 3, 4], 3); // => [1, 2, 3, 3, 3]
```

## See Also

[`hampel`](../g-h/hampel.md) tests against the median instead of replacing it, and [`medfilt2d`](../m-1/medfilt2d.md) is the 2-D form.
