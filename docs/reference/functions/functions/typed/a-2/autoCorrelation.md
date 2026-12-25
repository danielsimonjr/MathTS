# autoCorrelation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/convolution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
autoCorrelation(a: number[]): number[]
autoCorrelation(a: VectorMatrix): OutputMatrix
```

**See Also:** [`crossCorrelation`](../c-4/crossCorrelation.md) · [`parallelAutoCorr`](../p-1/parallelAutoCorr.md) · [`parallelConv`](../p-1/parallelConv.md) · [`parallelXCorr`](../p-1/parallelXCorr.md)
<!-- END GENERATED -->

Auto-correlation of a signal (cross-correlation with itself).

## Details

- `a` — Signal; the result is symmetric, length `2n - 1`.

## Examples

### Basic Examples

```ts
autoCorrelation([1, 2, 3]); // => [3, 8, 14, 8, 3]
```

## See Also

[`crossCorrelation`](../c-4/crossCorrelation.md).
