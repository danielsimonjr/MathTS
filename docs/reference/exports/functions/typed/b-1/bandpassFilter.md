# bandpassFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/fir.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bandpassFilter(samples: number[], low: number, high: number, order?: number | undefined): number[]
bandpassFilter(samples: VectorMatrix, low: number, high: number, order?: number | undefined): OutputMatrix
```

**See Also:** [`highpassFilter`](../h-3/highpassFilter.md) · [`lowpassFilter`](../l-4/lowpassFilter.md)
<!-- END GENERATED -->

Bandpass FIR filter between two cutoffs.

## Details

- `samples` — Signal.
- `low`, `high` — Normalized band edges.
- [`order`](../o/order.md) — Filter order.

## Examples

### Basic Examples

```ts
bandpassFilter([1, 2, 3], 0.1, 0.4, 2).length; // => 3
```

## See Also

[`lowpassFilter`](../l-4/lowpassFilter.md).
