# tsallisQExponentialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/lifetime-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/lifetime-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
tsallisQExponentialDist(lambda: number, q?: number): Distribution
```

**See Also:** [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md) · [`lindleyDist`](../k-l/lindleyDist.md) · [`maxwellDist`](../m/maxwellDist.md) · [`minStableDist`](../m/minStableDist.md) · [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md) · [`reflectedWeibullDist`](../r/reflectedWeibullDist.md) · [`shiftedExponentialDist`](../s/shiftedExponentialDist.md) · [`shiftedGammaDist`](../s/shiftedGammaDist.md)
<!-- END GENERATED -->

Tsallis q-exponential distribution, a generalized Pareto law.

## Details

- The rate `lambda` must be positive and the deformation `q` must be below `2`; `q` defaults to `1`.
- The density is `(2-q) lambda (1 - (1-q) lambda x)^(1/(1-q))`, on `[0, Infinity)` for `q >= 1` and on `[0, 1/(lambda(1-q))]` for `q < 1`.
- `q = 1` recovers `exponentialDist(lambda)`.

## Examples

### Basic Examples

```ts
tsallisQExponentialDist(1, 1.5).sf(2); // => 0.5
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`generalizedParetoDist`](../g/generalizedParetoDist.md), [`tsallisQGaussianDist`](../t-v/tsallisQGaussianDist.md), and [`paretoDist`](../p-q/paretoDist.md).
