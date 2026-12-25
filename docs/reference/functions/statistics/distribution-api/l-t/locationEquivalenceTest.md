# locationEquivalenceTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/resampling-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/resampling-methods.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
locationEquivalenceTest(groups: readonly (readonly f64[])[], opts?: LocationEquivalenceOptions): LocationEquivalenceResult
```

**See Also:** [`monteCarloTest`](monteCarloTest.md)
<!-- END GENERATED -->

Test whether two or more groups have equal location (Wolfram).

## Details

- `locationEquivalenceTest(groups, opts?)` screens the groups (Anderson-Darling or Jarque-Bera for normality, Levene for the variances) and picks the parametric test (`tTest`/`anova`) or the rank test (`mannWhitney`/`kruskalWallis`) accordingly; `method` and `alpha` override.
- The result carries `method`, `statistic`, `pValue`, `reject` and `alpha`.

## Examples

### Basic Examples

```ts
locationEquivalenceTest([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]).method; // => 'anova'
```

## See Also

[`anova`](../../tests-of-significance/a-p/anova.md) is the parametric pick; [`mannWhitneyTest`](../../tests-of-significance/a-p/mannWhitneyTest.md) the rank one.
