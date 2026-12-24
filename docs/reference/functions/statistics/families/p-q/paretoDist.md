# paretoDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/pareto.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/pareto.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
paretoDist(b: number, xm: number): Distribution
```

<!-- END GENERATED -->

Pareto Type I distribution with shape `b` and scale `xm`.

## Details

- The shape `b` and scale `xm` must both be positive.
- The support is `[xm, Infinity)`; the survival function is `(xm/x)^b`.
- The mean is `b xm/(b-1)` for `b > 1`, else infinite.

## Examples

### Basic Examples

```ts
paretoDist(3, 2).cdf(4); // => 0.875
paretoDist(3, 2).pdf(4); // => 0.09375
paretoDist(3, 2).mean; // => 3
```

## See Also

[`lomaxDist`](../k-l/lomaxDist.md), [`generalizedParetoDist`](../g/generalizedParetoDist.md), [`logUniformDist`](../k-l/logUniformDist.md), and [`truncatedParetoDist`](../t-v/truncatedParetoDist.md).
