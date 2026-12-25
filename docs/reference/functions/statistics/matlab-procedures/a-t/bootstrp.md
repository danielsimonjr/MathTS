# bootstrp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/resampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/resampling.ts)

**Surfaces:** functions export

**Usage**

```ts
bootstrp<T>(nboot: number, bootfun: (sample: T[]) => unknown, data: readonly T[], options?: BootstrpOptions): BootstrpResult
bootstrp<S extends readonly (readonly unknown[])[]>(nboot: number, bootfun: (...samples: { -readonly [K in keyof S]: S[K][number][]; }) => unknown, data: { sets: readonly [...S]; }, options?: BootstrpOptions): BootstrpResult
```

**See Also:** [`datasample`](datasample.md)
<!-- END GENERATED -->

Bootstrap replicates of a statistic under resampling with replacement.

## Details

- `bootstrp(nboot, bootfun, data, options?)` draws `nboot` resamples and applies `bootfun` to each; an observation is an element of a vector or a row of a matrix, and `{ sets: [...] }` keeps several data sets that resample the same observations, so pairs stay together.
- `weights` resamples unevenly, and `seed` or `stream` fixes the run; the result carries the statistic values in `bootstat`.

## Examples

### Basic Examples

```ts
const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
bootstrp(100, mean, [1, 2, 3, 4], { seed: 1 }).bootstat.length; // => 100
```

## See Also

[`bootstrapCI`](../../tests-of-significance/a-p/bootstrapCI.md) gives the interval form; [`datasample`](datasample.md) shows the resamples themselves.
