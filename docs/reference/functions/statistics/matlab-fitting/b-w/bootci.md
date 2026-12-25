# bootci

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/bootstrap-limits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/bootstrap-limits.ts)

**Surfaces:** functions export

**Usage**

```ts
bootci<T>(nboot: number, bootfun: (sample: T[]) => unknown, data: readonly T[], options?: BootciOptions): BootciResult
bootci<S extends readonly (readonly unknown[])[]>(nboot: number, bootfun: (...samples: { -readonly [K in keyof S]: S[K][number][]; }) => unknown, data: { sets: readonly [...S]; }, options?: BootciOptions): BootciResult
```

<!-- END GENERATED -->

Bootstrap confidence interval of a statistic, with the resample scheme of `bootstrp`.

## Details

- The resamples are those of `bootstrp` with the same seed: an observation is an element of a vector or a row of a matrix, and `{ sets }` holds several data sets that are resampled together; the percentiles are those of `prctile`.
- `type` ('bca' by default) picks the percentile, normal, corrected-percentile or studentized interval (short names 'per', 'norm', 'cper', 'stud'); `stderr` replaces the inner bootstrap of 'stud' with a caller's standard error, and `nbootstd` sizes it. `bootstrapCI` is the SciPy form with one number per statistic and independent samples.

## Examples

### Basic Examples

```ts
const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
const { ci } = bootci(2000, mean, [2, 4, 4, 5, 7, 9], { type: 'per', seed: 1 });
ci[0][0] < 5 && 5 < ci[1][0]; // => true
```

## See Also

[`bootstrp`](../../matlab-procedures/a-t/bootstrp.md) gives the replicates; [`bootstrapCI`](../../tests-of-significance/a-p/bootstrapCI.md) is the SciPy form.
