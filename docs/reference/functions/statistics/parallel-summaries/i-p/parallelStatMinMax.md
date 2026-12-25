# parallelStatMinMax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/order-and-product.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/order-and-product.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatMinMax(
  args_0: Float64Array<ArrayBufferLike>
): Promise<{ min: f64; max: f64; minIdx: i32; maxIdx: i32 }>;
function parallelStatMinMax(
  ...args: unknown[]
):
  | Promise<{ min: f64; max: f64; minIdx: i32; maxIdx: i32 }>
  | Promise<{ min: f64; max: f64; minIdx: i32; maxIdx: i32 }>;
```

**See Also:** [`parallelStatMax`](parallelStatMax.md) · [`parallelStatMedian`](parallelStatMedian.md) · [`parallelStatMin`](parallelStatMin.md) · [`parallelStatMode`](parallelStatMode.md) · [`parallelStatProd`](parallelStatProd.md)
<!-- END GENERATED -->

Parallel minimum and maximum in a single pass.

## Details

- The promise resolves to `{ min, max, minIdx, maxIdx }` with the indices of both extrema in the given order.
- An empty input throws in the pool path.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const both = await parallelStatMinMax([3, 1, 4]);
// both.min; // 1
// both.max; // 4
```

The promise carries the extrema and their indices in one pass.

## See Also

[`parallelStatMin`](parallelStatMin.md) and [`parallelStatMax`](parallelStatMax.md) run one pass each.
