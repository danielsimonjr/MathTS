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

Returns all values tied for the greatest frequency in a sample.

## Details

- For arrays and `Float64Array` inputs the function counts occurrences synchronously and returns the modes in ascending order. An empty input gives an empty array.

## Examples

### Basic Examples

```ts
parallelStatMode([1, 2, 2, 3]); // => [2]
parallelStatMode(new Float64Array([3, 1, 1, 3])); // => [1, 3]
parallelStatMode([]); // => []
```

## See Also

[`mode`](../../api-bindings/b-s/mode.md) also accepts multiple arguments.
