# meanCI

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/confidence-and-resampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/confidence-and-resampling.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
meanCI(sample: ScientificVector, confidence?: number): ConfidenceInterval
```

**See Also:** [`bootstrapCI`](bootstrapCI.md) · [`permutationTest`](permutationTest.md) · [`proportionCI`](proportionCI.md)
<!-- END GENERATED -->

Student-t confidence interval of a population mean.

## Details

- `meanCI(sample, confidence?)` returns `{ estimate, lower, upper, confidence }`; `confidence` defaults to 0.95 and at least 2 observations are needed.

## Examples

### Basic Examples

```ts
meanCI([1, 2, 3, 4, 5]); // => { estimate: 3, lower: 1.0367568385224415, upper: 4.963243161477559, confidence: 0.95 }
```

## See Also

[`proportionCI`](proportionCI.md) is the share form; [`studentTTest`](../s-t/studentTTest.md) tests a value instead.
