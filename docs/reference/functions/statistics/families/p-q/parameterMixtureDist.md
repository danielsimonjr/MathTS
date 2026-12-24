# parameterMixtureDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/composed-families/parameter-mixture.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/composed-families/parameter-mixture.ts)

**Surfaces:** functions export

**Usage**

```ts
parameterMixtureDist(family: (parameter: number) => Distribution, weight: Distribution, options?: ParameterMixtureOptions): Distribution
```

<!-- END GENERATED -->

Distribution of `X` when `X` given a parameter `t` has the law `family(t)`.

## Details

- `family` maps a parameter to a distribution; `weight` is the law of the parameter.
- A discrete weight gives a finite mixture; a continuous weight integrates over `t`.

## Examples

### Basic Examples

```ts
parameterMixtureDist((r) => poissonDist(r), gammaDist(3, 1)).pmf(2); // => 0.1875
parameterMixtureDist((r) => poissonDist(r), gammaDist(3, 1)).mean; // => 3
```

## See Also

[`mixtureDist`](../m/mixtureDist.md), [`poissonDist`](../p-q/poissonDist.md), [`gammaDist`](../g/gammaDist.md), and [`splicedDist`](../s/splicedDist.md).
