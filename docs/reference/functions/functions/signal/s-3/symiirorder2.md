# symiirorder2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
symiirorder2(input: RealSeq, r: number, omega: number, precision?: number): number[]
symiirorder2(input: readonly (readonly number[])[], r: number, omega: number, precision?: number): number[][]
symiirorder2(input: RealSeq | readonly (readonly number[])[], r: number, omega: number, precision: number = -1.0): number[] | number[][]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md)
<!-- END GENERATED -->

Second-order mirror-symmetric smoothing IIR filter.

## Details

- `symiirorder2(signal, r, omega, precision?)` implements `H(z) = cs² / ((1 - a2 z^-1 - a3 z^-2)(1 - a2 z - a3 z²))` with `a2 = 2r cos(omega)` and `a3 = -r²`, matching `scipy.signal.symiirorder2`.
- `r` must satisfy `|r| < 1`.

## Examples

### Basic Examples

```ts
symiirorder2([1, 1, 2, 2, 3], 0.5, 0.5).length; // => 5
```

## See Also

[`symiirorder1`](../s-2/symiirorder1.md) is the first-order form.
