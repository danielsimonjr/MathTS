# parallelStatProd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/order-and-product.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/order-and-product.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatProd(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
parallelStatProd(args_0: number, args_1: number): number
parallelStatProd(args_0: number, args_1: number, args_2: number): number
parallelStatProd(args_0: number, args_1: number, args_2: number, args_3: number): number
parallelStatProd(...args: unknown[]): number | Promise<number>
```

**See Also:** [`parallelStatMax`](parallelStatMax.md) · [`parallelStatMedian`](parallelStatMedian.md) · [`parallelStatMin`](parallelStatMin.md) · [`parallelStatMinMax`](parallelStatMinMax.md) · [`parallelStatMode`](parallelStatMode.md)
<!-- END GENERATED -->

Parallel product; an empty input gives 1.

## Details

- Two to four numbers multiply inline, short arrays run inline too (the pool decides by its threshold), and an empty input gives 1.
- The array form can return a promise.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const product = await parallelStatProd([1, 2, 3, 4]);
```

The product of that sample is 24.

## See Also

[`parallelStatSum`](parallelStatSum.md) adds instead; [`prod`](../../api-bindings/b-s/prod.md) is the synchronous name.
