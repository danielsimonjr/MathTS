# parallelStatNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/metrics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatNorm(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
parallelStatNorm(args_0: Float64Array<ArrayBufferLike>, args_1: number): number
parallelStatNorm(...args: unknown[]): number | Promise<number>
```

**See Also:** [`parallelStatCorr`](parallelStatCorr.md) · [`parallelStatDistance`](parallelStatDistance.md) · [`parallelStatMAD`](parallelStatMAD.md) · [`parallelStatMeanAD`](parallelStatMeanAD.md)
<!-- END GENERATED -->

Parallel norm of a vector (Euclidean by default).

## Details

- The two-argument form takes the p-norm parameter; `p = 2` (the default single-argument form) runs the plain pool pass, whose speed and bits the scaled 2-norm of core would lose (about 2 to 4.6 times slower).
- The result is a promise for a number.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const n = await parallelStatNorm([3, 4]);
```

The Euclidean norm of that vector is 5.

## See Also

[`parallelStatDistance`](parallelStatDistance.md) compares two vectors.
