# makedist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/likelihood-estimation/make-distribution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/likelihood-estimation/make-distribution.ts)

**Surfaces:** functions export

**Usage**

```ts
makedist(): string[]
makedist(name: string, parameters?: NamedParameters): NamedDistribution
makedist(name: string, ...parameters: number[]): NamedDistribution
```

<!-- END GENERATED -->

Creates a distribution object from a family name and named parameters.

## Details

- `makedist()` with no arguments lists the names (157 families).
- The parameter names are those of MATLAB, and absent parameters take the MATLAB default; the name is case-insensitive (makedist('Weibull', 2, 1.5).parameterNames === ['A', 'B']).
- 'Multinomial' ({ probabilities }, outcomes 1, 2, ...) and 'PiecewiseLinear' ({ x, Fx }) take vectors; [`distributionByName`](../../named-distributions/b-h/distributionByName.md) takes the parameters by position.

## Examples

### Basic Examples

```ts
makedist('Normal', { mu: 75, sigma: 10 }).cdf(75); // => 0.5
makedist('Weibull', 2, 1.5).parameterNames; // => ['A', 'B']
makedist('PiecewiseLinear', { x: [0, 1], Fx: [0, 1] }).mean; // => 0.5
```

## See Also

[`distributionByName`](../../named-distributions/b-h/distributionByName.md) takes the parameters by position; [`fitdist`](../../named-distributions/b-h/fitdist.md) fits from data; [`mle`](mle.md) estimates without a distribution object.
