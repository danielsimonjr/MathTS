# phasecor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
phasecor(phasevec: RealSeq, opts?: UnwrapPhaseOptions): number[]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](phase.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md) · [`savgolFilter`](../s-1/savgolFilter.md)
<!-- END GENERATED -->

Unwrap elementwise phases.

## Details

- `phasecor(phasevec)` removes the `2π` jumps of consecutive phases so the sequence becomes continuous, matching PTC Mathcad `phasecor`.

## Examples

### Basic Examples

```ts
phasecor([0, 3, -3, 6]); // => [0, 3, 3.2831853071795862, 6]
```

## See Also

[`phase`](../p-1/phase.md) is the plain phase, and [`unwrap`](../u-v/unwrap.md) is the general unwrap with a period.
