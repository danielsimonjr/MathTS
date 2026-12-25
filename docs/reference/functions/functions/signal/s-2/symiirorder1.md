# symiirorder1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
symiirorder1(signal: RealSeq, c0: number, z1: number, precision?: number): number[]
symiirorder1(signal: readonly (readonly number[])[], c0: number, z1: number, precision?: number): number[][]
symiirorder1(signal: RealSeq | readonly (readonly number[])[], c0: number, z1: number, precision: number = -1.0): number[] | number[][]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md)
<!-- END GENERATED -->

First-order mirror-symmetric smoothing IIR filter.

## Details

- `symiirorder1(signal, c0, z1, precision?)` implements `H(z) = c0 / ((1 - z1 z^-1)(1 - z1 z))` and filters forward and back with half-sample mirror-symmetric boundaries, matching `scipy.signal.symiirorder1`.
- `z1` must satisfy `|z1| < 1`.

## Examples

### Basic Examples

```ts
symiirorder1([1, 1, 1, 2, 2], 1, 0.5).length; // => 5
```

## See Also

[`symiirorder2`](../s-3/symiirorder2.md) is the second-order form.
