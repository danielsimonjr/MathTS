# probabilityDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/composed-families/user-density.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/composed-families/user-density.ts)

**Surfaces:** functions export

**Usage**

```ts
probabilityDist(spec: JointDensitySpec): JointDistribution
probabilityDist(spec: UnivariateDensitySpec): Distribution
```

<!-- END GENERATED -->

Distribution of a user-defined density or hazard.

## Details

- `spec` gives one of `pdf`, `cdf`, `sf` or `hazard`, with a `support` (and optionally `step` for a discrete law).
- With `normalize: true` the `pdf` is scaled to total 1.
- A multi-interval `support` gives a joint law.

## Examples

### Basic Examples

```ts
probabilityDist({ pdf: (x) => x * x, support: [0, 1], normalize: true }).mean; // => 0.75
probabilityDist({ hazard: () => 2, support: [0, Infinity] }).mean; // => 0.5
```

## See Also

[`rvContinuous`](../r/rvContinuous.md), [`rvDiscrete`](../r/rvDiscrete.md), [`transformedDist`](../t-v/transformedDist.md), and [`mixtureDist`](../m/mixtureDist.md).
