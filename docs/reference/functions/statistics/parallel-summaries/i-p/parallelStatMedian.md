# parallelStatMedian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/order-and-product.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/order-and-product.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatMedian(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
parallelStatMedian(args_0: number, args_1: number): number
parallelStatMedian(args_0: number, args_1: number, args_2: number): number
parallelStatMedian(...args: unknown[]): number | Promise<number>
```

**See Also:** [`parallelStatMax`](parallelStatMax.md) · [`parallelStatMin`](parallelStatMin.md) · [`parallelStatMinMax`](parallelStatMinMax.md) · [`parallelStatMode`](parallelStatMode.md) · [`parallelStatProd`](parallelStatProd.md)
<!-- END GENERATED -->

Parallel median by quickselect, never sorted (NaN-free input).

## Details

- One order statistic (two for an even length) is selected in O(n) average time on a copy; input that holds a NaN takes the sort path, which orders NaN last, because quickselect has no defined result for NaN.
- An empty sample gives NaN.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const median = await parallelStatMedian([3, 1, 4, 2]);
```

The median of that sample is 2.5, and a five-element odd sample gives its middle value.

## See Also

[`parallelStatQuantile`](parallelStatQuantile.md) interpolates after a full sort; [`medianSelect`](medianSelect.md) is the synchronous selection.
