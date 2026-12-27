# benfordDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/integer-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/integer-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
benfordDist(base?: number): Distribution
```

**See Also:** [`betaNegativeBinomialDist`](betaNegativeBinomialDist.md) · [`boltzmannDist`](boltzmannDist.md) · [`borelTannerDist`](borelTannerDist.md) · [`discreteLaplaceDist`](../c-d/discreteLaplaceDist.md) · [`fisherHypergeometricDist`](../e-f/fisherHypergeometricDist.md)
<!-- END GENERATED -->

Benford distribution of the leading digit.

## Details

- The base `b` is an integer from 3 to `5,000,000` (default 10).
- The mass at leading digit `k` is `log_b(1 + 1/k)` for `k = 1 .. b-1`.

## Examples

### Basic Examples

```ts
benfordDist(10).pmf(1); // => 0.30102999566398114
benfordDist(10).mean; // => 3.440236967123206
```

## See Also

[`discreteUniformDist`](../c-d/discreteUniformDist.md), [`zipfDist`](../w-z/zipfDist.md), [`logUniformDist`](../k-l/logUniformDist.md), and [`categoricalDist`](../c-d/categoricalDist.md).
