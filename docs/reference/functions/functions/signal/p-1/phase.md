# phase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
phase(v: PhaseValue): number
phase(v: readonly PhaseValue[] | Float64Array): number[]
phase(v: readonly (readonly PhaseValue[])[]): number[][]
phase(v: PhaseValue | readonly PhaseValue[] | Float64Array | readonly (readonly PhaseValue[])[]): number | number[] | number[][]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phasecor`](phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md) · [`savgolFilter`](../s-1/savgolFilter.md)
<!-- END GENERATED -->

Elementwise phase angle.

## Details

- `phase(v)` computes the phase angle of each entry in radians in `[-π, π]`, of real or complex entries (`{ re, im }`), 1-D arrays, and 2-D matrices (PTC Mathcad `phase`).

## Examples

### Basic Examples

```ts
phase([1, 0, -1]); // => [0, 0, Math.PI]
```

## See Also

[`phasecor`](../p-1/phasecor.md) unwraps these angles.
