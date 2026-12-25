# parallelStatSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/moments.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatSum(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
parallelStatSum(args_0: number, args_1: number): number
parallelStatSum(args_0: number, args_1: number, args_2: number): number
parallelStatSum(args_0: number, args_1: number, args_2: number, args_3: number): number
parallelStatSum(...args: unknown[]): number | Promise<number>
```

**See Also:** [`parallelStatMean`](parallelStatMean.md) · [`parallelStatStd`](parallelStatStd.md) · [`parallelStatVariance`](parallelStatVariance.md)
<!-- END GENERATED -->

Parallel sum with the pool's compensated summation.

## Details

- An array or a Float64Array dispatches through the pool; the result is a promise for a number.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const total = await parallelStatSum([1, 2, 3]);
```

The total of that sample is 6.

## See Also

[`parallelStatProd`](parallelStatProd.md) multiplies instead; [`parallelStatCumsum`](parallelStatCumsum.md) prefixes it.
