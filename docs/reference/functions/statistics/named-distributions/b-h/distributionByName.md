# distributionByName

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/by-name.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/by-name.ts)

**Surfaces:** functions export

**Usage**

```ts
distributionByName(name: string, ...params: number[]): Distribution
```

**See Also:** [`distributionNames`](distributionNames.md) · [`icdf`](../i-q/icdf.md) · [`randomFromDist`](../r-w/randomFromDist.md)
<!-- END GENERATED -->

Creates a distribution object from a family name and its MATLAB parameters.

## Details

- The case, spaces and dashes in the name do not matter, and the short MATLAB names work ('norm', 'gam', 'wbl'); absent parameters take the MATLAB defaults.
- The parameters are those of MATLAB: the second parameter of 'Gamma' is the scale, 'Exponential' has its mean and 'Weibull' has the scale first.

## Examples

### Basic Examples

```ts
distributionByName('Gamma', 2, 3).mean; // => 6
distributionByName('norm', 0, 1).cdf(0); // => 0.5
```

## See Also

[`distributionNames`](distributionNames.md) lists the names; [`makedist`](../../likelihood-estimation/m-p/makedist.md) takes named parameter records.
