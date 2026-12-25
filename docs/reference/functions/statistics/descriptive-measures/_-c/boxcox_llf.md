# boxcox_llf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/boxcox.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/boxcox.ts)

**Surfaces:** functions export

**Usage**

```ts
boxcox_llf(lmb: number, data: NumericSequence): number
```

**See Also:** [`boxcox`](boxcox.md) · [`boxcox_normmax`](boxcox_normmax.md) · [`boxcox_normplot`](boxcox_normplot.md)
<!-- END GENERATED -->

Box-Cox log-likelihood function of a data sample at parameter `lmbda` (`scipy.stats.boxcox_llf` parity).

## Details

- Exact profile log-likelihood of the Box-Cox-transformed sample; larger is a better fit.
- Data must be strictly positive and finite.

## Examples

### Basic Examples

```ts
boxcox_llf(0.3, [1, 2, 3, 4, 5]); // => -1.7688908690265364
```

## See Also

[`boxcox_normmax`](boxcox_normmax.md) maximizes this function.
