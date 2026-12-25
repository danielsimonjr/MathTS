# parallelStatVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/moments.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatVariance(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
function parallelStatVariance(args_0: Float64Array<ArrayBufferLike>, args_1: string): Promise<number>;
parallelStatVariance(args_0: number, args_1: number): number
parallelStatVariance(args_0: number, args_1: number, args_2: number): number
parallelStatVariance(...args: unknown[]): number | Promise<number>
```

**See Also:** [`parallelStatMean`](parallelStatMean.md) · [`parallelStatStd`](parallelStatStd.md) · [`parallelStatSum`](parallelStatSum.md)
<!-- END GENERATED -->

Parallel variance with Welford accumulation; unbiased by default.

## Details

- The pool computes the population variance and the wrapper converts to the sample variance (n-1 denominator); the second argument is the normalization: 'unbiased' (default), 'uncorrected' or 'biased'.
- The result is a promise for a number.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const variance = await parallelStatVariance([1, 2, 3, 4]);
```

The default gives the sample variance 1.6666666666666667 of that sample; `{ normalization: 'biased' }` would give the population one.

## See Also

[`parallelStatStd`](parallelStatStd.md) takes the root of the same quantity.
