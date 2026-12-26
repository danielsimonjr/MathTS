# parallelAutoCorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/convolution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelAutoCorr(
  args_0: Float64Array<ArrayBufferLike>
): Promise<Float64Array<ArrayBufferLike>>;
function parallelAutoCorr(...args: unknown[]): Promise<Float64Array<ArrayBufferLike>>;
```

**See Also:** [`autoCorrelation`](../a-2/autoCorrelation.md) · [`crossCorrelation`](../c-4/crossCorrelation.md) · [`parallelConv`](parallelConv.md) · [`parallelXCorr`](parallelXCorr.md)
<!-- END GENERATED -->

Parallel auto-correlation of a `Float64Array` signal.

## Details

- `x` — `Float64Array` input.
- Returns a `Promise<Float64Array>`.

## Examples

### Basic Examples

```ts
Array.from(await parallelAutoCorr(Float64Array.of(1, 2, 3))); // => [3, 8, 14, 8, 3]
```

## See Also

[`autoCorrelation`](../a-2/autoCorrelation.md).
