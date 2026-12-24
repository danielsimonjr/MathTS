# tLocationScaleDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/t-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/t-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
tLocationScaleDist(mu: f64, sigma: f64, nu: f64): Distribution
```

<!-- END GENERATED -->

Student t distribution with location `mu` and scale `sigma`.

## Details

- `mu` must be finite, `sigma` a finite positive number, and `nu` positive.
- It is `mu + sigma * T` for `T ~ t(nu)`.
- The variance is `sigma^2 nu/(nu-2)` for `nu > 2`.

## Examples

### Basic Examples

```ts
tLocationScaleDist(1, 2, 5).mean; // => 1
tLocationScaleDist(1, 2, 5).variance; // => 6.666666666666667
```

## See Also

[`tDist`](../t-v/tDist.md), [`normalDist`](../n-o/normalDist.md), [`cauchyDist`](../c-d/cauchyDist.md), and [`jonesFaddySkewTDist`](../h-j/jonesFaddySkewTDist.md).
