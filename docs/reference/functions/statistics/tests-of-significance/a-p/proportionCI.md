# proportionCI

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/confidence-and-resampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/confidence-and-resampling.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
proportionCI(successes: number, n: number, confidence?: number, method?: ProportionCIMethod): ConfidenceInterval
```

**See Also:** [`bootstrapCI`](bootstrapCI.md) · [`meanCI`](meanCI.md) · [`permutationTest`](permutationTest.md)
<!-- END GENERATED -->

Confidence interval of a binomial proportion: Wald, Clopper-Pearson exact or Wilson.

## Details

- `proportionCI(successes, n, confidence?, method?)` defaults to the Wald interval; 'exact' gives the Clopper-Pearson beta interval and 'wilson' the Wilson score interval, with `confidence` defaulting to 0.95.

## Examples

### Basic Examples

```ts
proportionCI(40, 100); // => { estimate: 0.4, lower: 0.3039817664728939, upper: 0.49601823352710617, confidence: 0.95 }
proportionCI(40, 100, 0.95, 'wilson'); // => { estimate: 0.4, lower: 0.3094012864324589, upper: 0.4979974132089382, confidence: 0.95 }
```

## See Also

{binomialTest@tests-of-significance} tests a value; {meanCI@tests-of-significance} is the mean form.
