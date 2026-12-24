# compoundPoissonDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/compound-laws/compound-poisson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/compound-laws/compound-poisson.ts)

**Surfaces:** functions export

**Usage**

```ts
compoundPoissonDist(lambda: number, jumpDist: Distribution): Distribution
```

<!-- END GENERATED -->

Compound Poisson distribution: the sum of a Poisson number of independent jumps.

## Details

- `lambda > 0` is the expected number of jumps and `jumpDist` the law of one jump.
- The mean is `lambda * E[J]` and the variance is `lambda * E[J^2]`.
- Integer jumps give a discrete law; continuous jumps give a mixed law with `P(0) = exp(-lambda)`.

## Examples

### Basic Examples

```ts
compoundPoissonDist(2, exponentialDist(1)).cdf(0); // => 0.1353352832366127
compoundPoissonDist(2, exponentialDist(1)).mean; // => 2
compoundPoissonDist(2, exponentialDist(1)).variance; // => 4
```

## See Also

[`poissonDist`](../p-q/poissonDist.md), [`poissonConsulDist`](../p-q/poissonConsulDist.md), [`polyaAeppliDist`](../p-q/polyaAeppliDist.md), and [`mixtureDist`](../m/mixtureDist.md).
