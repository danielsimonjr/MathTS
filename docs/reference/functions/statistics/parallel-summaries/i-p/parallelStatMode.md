# parallelStatMode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/order-and-product.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/order-and-product.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
parallelStatMode(args_0: Float64Array<ArrayBufferLike>): number[]
parallelStatMode(...args: unknown[]): number[]
```

**See Also:** [`parallelStatMax`](parallelStatMax.md) · [`parallelStatMedian`](parallelStatMedian.md) · [`parallelStatMin`](parallelStatMin.md) · [`parallelStatMinMax`](parallelStatMinMax.md) · [`parallelStatProd`](parallelStatProd.md)
<!-- END GENERATED -->

Parallel mode of a sample.

## Details

- `parallelStatMode(data)` finds the most frequent value through the pool; the result is a promise for the mode value.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const mode = await parallelStatMode([1, 2, 2, 3]);
```

The mode of that sample is 2.

## See Also

[`mode`](../../api-bindings/b-s/mode.md) is the synchronous name.
