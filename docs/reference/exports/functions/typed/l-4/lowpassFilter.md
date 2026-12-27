# lowpassFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/fir.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lowpassFilter(samples: number[], cutoff: number, order?: number | undefined): number[]
lowpassFilter(samples: VectorMatrix, cutoff: number, order?: number | undefined): OutputMatrix
```

**See Also:** [`bandpassFilter`](../b-1/bandpassFilter.md) · [`highpassFilter`](../h-3/highpassFilter.md)
<!-- END GENERATED -->

Lowpass FIR filter by windowed sinc.

## Details

- `samples` — Signal.
- `cutoff` — Normalized cutoff in `(0, 1)` of the Nyquist interval.
- [`order`](../o/order.md) — Filter order (taps).

## Examples

### Basic Examples

```ts
lowpassFilter([1, 2, 3], 0.2, 3).length; // => 3
```

## See Also

[`highpassFilter`](../h-3/highpassFilter.md) and [`bandpassFilter`](../b-1/bandpassFilter.md).
