# sampsizepwr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-inference/sample-size.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-inference/sample-size.ts)

**Surfaces:** functions export

**Usage**

```ts
sampsizepwr(test: SampleSizeTest, p0: number | readonly number[], p1?: number | null, power?: number | null, n?: number | null, options?: SampsizepwrOptions): number
```

<!-- END GENERATED -->

Sample size, power or detectable alternative of a test, given the other two.

## Details

- Give two of `p1`, `power` and `n`; the function returns the absent one, and with only `p1` it sizes for a power of 0.9.
- `test` picks the family: 'z' (mean, known standard deviation, `p0 = [mu, sigma]`), 't', 't2' (two samples with pooled variance), 'var' (chi-square variance) and 'p' (exact binomial proportion).
- A size is the smallest integer whose power suffices; the second sample of 't2' has `ceil(ratio * n)` values. The power of the binomial test is not monotone in `n`, so sizes above 5,000 search only down to 80 % of a sufficient size; an alternative for `tail: 'both'` lies above `p0`.

## Examples

### Basic Examples

```ts
sampsizepwr('t', [0, 1], 2, null, 10); // => 0.9998419874351864
sampsizepwr('t', [0, 1], 2, 0.9, null); // => 5
```

## See Also

[`ztest`](ztest.md) runs the sized test; [`vartest`](vartest.md) is the 'var' test; [`bootstrapCI`](../../tests-of-significance/a-p/bootstrapCI.md) resamples instead of sizing.
