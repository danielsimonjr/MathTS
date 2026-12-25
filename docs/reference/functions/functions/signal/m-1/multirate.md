# multirate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
multirate(x: RealSeq, n: number, m: number, filterCoeffs?: RealSeq): number[]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](medfilt1.md) · [`medfilt2d`](medfilt2d.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md) · [`savgolFilter`](../s-1/savgolFilter.md)
<!-- END GENERATED -->

Polyphase rational resampler (Mathcad).

## Details

- `multirate(x, n, m, filterCoeffs?)` resamples by the factor `n / m` through the FIR tap polyphase filter, or an automatically designed anti-alias FIR when `filterCoeffs` is omitted (PTC Mathcad `multirate`).

## Examples

### Basic Examples

```ts
multirate([1, 2, 3, 4], 2, 1).length; // => 8
```

## See Also

[`upfirdn`](../u-v/upfirdn.md) is the plain up-filter-down chain.
