# parallelStatStd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/moments.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatStd(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
function parallelStatStd(args_0: Float64Array<ArrayBufferLike>, args_1: string): Promise<number>;
function parallelStatStd(...args: unknown[]): Promise<number>;
```

**See Also:** [`parallelStatMean`](parallelStatMean.md) · [`parallelStatSum`](parallelStatSum.md) · [`parallelStatVariance`](parallelStatVariance.md)
<!-- END GENERATED -->

Parallel standard deviation, scaling the pool's population value instead of rooting the variance.

## Details

- The standard deviation is the pool's population value times the degree-1 factor `sqrt(n / (n - k))`, because the squares of data of order 1e-160 are subnormal and a root of the variance would lose digits.
- For `n > 1`, `k` is 1 for `'unbiased'` (default), 0 for `'uncorrected'` and −1 for `'biased'`. The array form returns a promise.

## Examples

### Basic Examples

```ts
const std = await parallelStatStd([1, 2, 3, 4]);
std; // => 1.2909944487358056
```

### Options

The population standard deviation uses the divisor `n`.

```ts
await parallelStatStd(new Float64Array([1, 2, 3, 4]), 'uncorrected'); // => 1.118033988749895
```

## See Also

[`parallelStatVariance`](parallelStatVariance.md) is the square.
