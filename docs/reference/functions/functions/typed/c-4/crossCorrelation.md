# crossCorrelation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/convolution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
crossCorrelation(a: number[], b: number[]): number[]
crossCorrelation(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
crossCorrelation(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`autoCorrelation`](../a-2/autoCorrelation.md) · [`parallelAutoCorr`](../p-1/parallelAutoCorr.md) · [`parallelConv`](../p-1/parallelConv.md) · [`parallelXCorr`](../p-1/parallelXCorr.md)
<!-- END GENERATED -->

Cross-correlation of two real signals by sliding dot product.

## Details

- `a`, `b` — Signals; the result has length `a.length + b.length - 1`.

## Examples

### Basic Examples

```ts
crossCorrelation([1, 2], [1, 0]); // => [0, 1, 2]
```

## See Also

[[`correlate`](../c-3/correlate.md)](../c-3/correlate.md).
