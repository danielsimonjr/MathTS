# GibbsPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
GibbsPointProcess(spec: GibbsPointProcessInput, d?: number): GibbsPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](EstimatedPointProcess.md) · [`FindPointProcessParameters`](FindPointProcessParameters.md) · [`HardcorePointProcess`](HardcorePointProcess.md) · [`InhomogeneousPoissonPointProcess`](../i-p/InhomogeneousPoissonPointProcess.md)
<!-- END GENERATED -->

Spec object of a general Gibbs point process from a Papangelou or density description.

## Details

- `GibbsPointProcess(spec, d?)` accepts four forms, each also as a two- or three-element array whose first element is the type name: `['PairPotential', mu, phi]` (activity `mu` and radial pair potential `phi(r)`), `['PairInteraction', mu, h]` (activity `mu` and pair interaction `h(r) in [0, 1]`), `['Papangelou', lambdaStar]` (the Papangelou intensity as a function of a point and the current configuration) or `['Density', density]` (the probability density of a whole configuration).
- The spec exposes `mu`, `pairInteraction(r)` or `papangelou(u, config)` or `density(config)` per form, plus `gibbsType`, `dimension` and `ripleyK` (`NaN` in general).
- The process simulates via birth-death-move Metropolis-Hastings through [`RandomFunction`](../q-s/RandomFunction.md).

## Examples

### Basic Examples

```ts
const p = GibbsPointProcess(['Papangelou', (u, cfg) => 3], 2);
p.papangelou([0, 0], []); // => 3
```

## See Also

[`StraussPointProcess`](../q-s/StraussPointProcess.md) is the standard pair-interaction special case.
