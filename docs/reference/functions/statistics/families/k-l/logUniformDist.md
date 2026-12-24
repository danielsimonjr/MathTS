# logUniformDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/log-uniform.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/log-uniform.ts)

**Surfaces:** functions export

**Usage**

```ts
logUniformDist(lower: f64, upper: f64): Distribution
```

<!-- END GENERATED -->

Log-uniform (reciprocal) distribution on `[lower, upper]`.

## Details

- `0 < lower < upper < Infinity` must hold.
- The density is `1/(x ln(upper/lower))`; the logarithm is uniform on `[ln(lower), ln(upper)]`.
- The median is `sqrt(lower*upper)`.

## Examples

### Basic Examples

```ts
logUniformDist(1, 100).median(); // => 10
logUniformDist(1, 100).mean; // => 21.497576854210973
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`logNormalDist`](../k-l/logNormalDist.md), [`paretoDist`](../p-q/paretoDist.md), and [`logLaplaceDist`](../k-l/logLaplaceDist.md).
