# boxcox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/boxcox.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/boxcox.ts)

**Surfaces:** functions export

**Usage**

```ts
boxcox(x: NumericSequence, lmbda: number): number[]
boxcox(x: NumericSequence, opts: { lmbda: number; }): number[]
boxcox(x: NumericSequence, opts?: { alpha?: number; }): BoxCoxResult
```

**See Also:** [`boxcox_llf`](boxcox_llf.md) · [`boxcox_normmax`](boxcox_normmax.md) · [`boxcox_normplot`](boxcox_normplot.md)
<!-- END GENERATED -->

Box-Cox power transformation of positive data (`scipy.stats.boxcox` parity).

## Details

- The transform is `(x^λ − 1)/λ`, and `ln(x)` at `λ = 0`; data must be strictly positive and finite.
- `{ lmbda }` fixes the parameter; omitted, it is estimated by maximum likelihood and the result is `{ transformed, lambda }`.
- `{ alpha }` in `(0, 1)` adds a `(1 − alpha)` profile-likelihood confidence interval on the estimated lambda.

## Examples

### Basic Examples

```ts
boxcox([1, 2, 3, 4], { lmbda: 0 }); // => [0, 0.6931471805599453, 1.0986122886681096, 1.3862943611198906]
boxcox([1, 2, 3, 4], { lmbda: 0.5 }); // => [0, 0.8284271247461901, 1.4641016151377544, 2]
```

### Scope

```ts
boxcox([1, 2, 3, 4]).lambda; // => 0.6604633712095739
```

## See Also

[`boxcox_normmax`](boxcox_normmax.md) finds the lambda that maximizes the fit.
