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

- For a sample of size `n > 1`, the second argument selects the divisor for the sum of squared deviations. The default `'unbiased'` uses `n - 1`, `'uncorrected'` uses `n` and `'biased'` uses `n + 1`.
- An array or `Float64Array` returns a promise. Two or three scalar arguments return the sample variance synchronously.

## Examples

### Basic Examples

```ts
const variance = await parallelStatVariance([1, 2, 3, 4]);
variance; // => 1.6666666666666667
```

### Options

These four values have a sum of squared deviations of 5. To treat them as the whole population, divide by 4.

```ts
const data = new Float64Array([1, 2, 3, 4]);
await parallelStatVariance(data, 'uncorrected'); // => 1.25
await parallelStatVariance(data, 'biased'); // => 1
```

## See Also

[`parallelStatStd`](parallelStatStd.md) takes the root of the same quantity.
