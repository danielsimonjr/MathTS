# parallelXCorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/convolution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelXCorr(
  args_0: Float64Array<ArrayBufferLike>,
  args_1: Float64Array<ArrayBufferLike>
): Promise<Float64Array<ArrayBufferLike>>;
function parallelXCorr(...args: unknown[]): Promise<Float64Array<ArrayBufferLike>>;
```

**See Also:** [`autoCorrelation`](../a-2/autoCorrelation.md) · [`crossCorrelation`](../c-4/crossCorrelation.md) · [`parallelAutoCorr`](parallelAutoCorr.md) · [`parallelConv`](parallelConv.md)
<!-- END GENERATED -->

Parallel cross-correlation of two `Float64Array` signals.

## Details

- `x`, `h` — `Float64Array` inputs.
- Returns a `Promise<Float64Array>`.

## Examples

### Basic Examples

```ts
Array.from(await parallelXCorr(Float64Array.of(1, 2), Float64Array.of(1, 0))); // => [0, 1, 2]
```

## See Also

[`crossCorrelation`](../c-4/crossCorrelation.md).
