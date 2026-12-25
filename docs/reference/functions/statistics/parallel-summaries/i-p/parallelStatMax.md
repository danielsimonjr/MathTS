# parallelStatMax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/order-and-product.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/order-and-product.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatMax(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
parallelStatMax(args_0: number, args_1: number): number
parallelStatMax(args_0: number, args_1: number, args_2: number): number
parallelStatMax(args_0: number, args_1: number, args_2: number, args_3: number): number
parallelStatMax(...args: unknown[]): number | Promise<number>
```

**See Also:** [`parallelStatMedian`](parallelStatMedian.md) · [`parallelStatMin`](parallelStatMin.md) · [`parallelStatMinMax`](parallelStatMinMax.md) · [`parallelStatMode`](parallelStatMode.md) · [`parallelStatProd`](parallelStatProd.md)
<!-- END GENERATED -->

Parallel maximum, or the largest of two to four numbers.

## Details

- An array or a Float64Array dispatches through the pool, two to four numbers take `Math.max` inline, and an empty array gives `-Infinity`.
- The array form is a promise for a number.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const maximum = await parallelStatMax([3, 1, 4]);
```

The sample's maximum is 4.

## See Also

[`parallelStatMin`](parallelStatMin.md) is the mirror; [`parallelStatMinMax`](parallelStatMinMax.md) gets both in one pass.
