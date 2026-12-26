# copulacdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/copulas/copula-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/copulas/copula-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
copulacdf(family: CopulaFamily, u: readonly ArrayLike<number>[], param: number | readonly (readonly number[])[], nu?: number, options?: Omit<MvnCdfOptions, 'lower'>): number[]
```

**See Also:** [`copulaparam`](copulaparam.md) · [`copulapdf`](copulapdf.md) · [`copularnd`](copularnd.md) · [`copulastat`](copulastat.md)
<!-- END GENERATED -->

Distribution function of a copula at the rows of `u`.

## Details

- `family` is 'Gaussian', 't', 'Clayton', 'Frank' or 'Gumbel'; `param` is the correlation (a number for two coordinates, or a matrix) or the family parameter, and `nu` is the degrees of freedom of the t copula. Coordinates outside [0, 1] move to the nearest end.
- MATLAB has the Clayton, Frank and Gumbel copulas for two coordinates; here the dimension is that of the points (the Frank parameter must stay non-negative above two). Accuracy options (`absTol`, `maxPoints`, `seed`) apply to elliptical copulas from four coordinates.

## Examples

### Basic Examples

```ts
copulacdf('Clayton', [[0.5, 0.5]], 1); // => [0.33333333333333337]
```

### Properties and Relations

Each row contains marginal probabilities. Setting one coordinate to 1 leaves the other marginal. For this Clayton copula the joint probability exceeds the independent value `0.4 × 0.6 = 0.24`.

```ts
copulacdf(
  'Clayton',
  [
    [0.4, 1],
    [1, 0.6],
    [0.4, 0.6],
  ],
  1
); // => [0.4, 0.6, 0.31578947368421056]
```

## See Also

[`copulapdf`](copulapdf.md) is the density; [`copulaDist`](copulaDist.md) builds the joint law.
