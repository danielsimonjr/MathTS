# davisDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bessel-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bessel-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
davisDist(b: number, n: number, mu?: number): Distribution
```

**See Also:** [`generalizedHyperbolicDist`](../g/generalizedHyperbolicDist.md) · [`generalizedInverseGaussianDist`](../g/generalizedInverseGaussianDist.md) · [`hyperbolicDist`](../h-j/hyperbolicDist.md)
<!-- END GENERATED -->

Davis distribution: the law of `mu + b/Y` for a Planck-distributed `Y`.

## Details

- The scale `b > 0` and shape `n > 1`; `mu` is the lower end of the support.
- `Y` has density proportional to `y^(n-1)/(exp(y) - 1)`.
- The moment of order `r` exists for `n > r + 1`.

## Examples

### Basic Examples

```ts
davisDist(1, 4).mean; // => 0.3702088451087163
```

## See Also

[`planckDist`](../p-q/planckDist.md), [`gammaDist`](../g/gammaDist.md), [`inverseGammaDist`](../h-j/inverseGammaDist.md), and [`lindleyDist`](../k-l/lindleyDist.md).
