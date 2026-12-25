# unwrap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
unwrap(p: RealSeq, tolOrOpts?: number | UnwrapPhaseOptions, dim?: number): number[]
unwrap(p: readonly (readonly number[])[], tolOrOpts?: number | UnwrapPhaseOptions, dim?: number): number[][]
unwrap(p: RealSeq | readonly (readonly number[])[], tolOrOpts?: number | UnwrapPhaseOptions, dim?: number): number[] | number[][]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md)
<!-- END GENERATED -->

Unwrap phase angles by a given period.

## Details

- `unwrap(p, tol?, dim?)` (or `(p, { tol?, dim?, period })`) adds multiples of the period (default `2π`) so consecutive angles differ by less than `tol` (MATLAB `unwrap`, numpy `unwrap`).

## Examples

### Basic Examples

```ts
unwrap([0, 3, -3, 6]); // => [0, 3, 3.2831853071795862, 6]
```

## See Also

[`phasecor`](../p-1/phasecor.md) is the Mathcad unwrap of phase angles.
