# highpassFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/fir.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
highpassFilter(samples: number[], cutoff: number, order?: number | undefined): number[]
highpassFilter(samples: VectorMatrix, cutoff: number, order?: number | undefined): OutputMatrix
```

**See Also:** [`bandpassFilter`](../b-1/bandpassFilter.md) · [`lowpassFilter`](../l-4/lowpassFilter.md)
<!-- END GENERATED -->

Highpass FIR filter by windowed sinc.

## Details

- `samples`, `cutoff`, [`order`](../o/order.md) — As `lowpassFilter`.

## Examples

### Basic Examples

```ts
highpassFilter([1, 2, 3], 0.2, 3).length; // => 3
```

## See Also

[`lowpassFilter`](../l-4/lowpassFilter.md).
