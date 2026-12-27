# discreteUniformDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/discrete-uniform.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/discrete-uniform.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
discreteUniformDist(lo: number, hi: number): Distribution
```

<!-- END GENERATED -->

Discrete uniform distribution on the integers `lo..hi` inclusive.

## Details

- `lo` and `hi` must be integers with `lo <= hi`, otherwise the constructor throws.
- Every integer in `[lo, hi]` has equal probability `1/(hi - lo + 1)`.
- The mean is `(lo + hi)/2` and the variance is `((hi - lo + 1)^2 - 1)/12`.

## Examples

### Basic Examples

```ts
discreteUniformDist(1, 6).pmf(3); // => 0.16666666666666666
discreteUniformDist(1, 6).cdf(3); // => 0.5
discreteUniformDist(1, 6).mean; // => 3.5
discreteUniformDist(1, 6).variance; // => 2.9166666666666665
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`geometricDist`](../g/geometricDist.md), [`binomialDist`](../a-b/binomialDist.md), and [`categoricalDist`](../c-d/categoricalDist.md).
