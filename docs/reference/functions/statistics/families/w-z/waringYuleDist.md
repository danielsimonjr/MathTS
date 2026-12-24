# waringYuleDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/power-law-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/power-law-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
waringYuleDist(alpha: number, beta?: number): Distribution
```

**See Also:** [`logSeriesDist`](../k-l/logSeriesDist.md) · [`yuleSimonDist`](yuleSimonDist.md) · [`zipfDist`](zipfDist.md) · [`zipfianDist`](zipfianDist.md)
<!-- END GENERATED -->

Waring–Yule distribution: a geometric number of failures with a beta-distributed probability.

## Details

- The shapes `alpha > 0` and `beta > 0` (default `1`); moments of order `n < alpha` exist.
- The mass is `alpha (beta)_k/(alpha+beta)_(k+1)` at `k = 0, 1, ...`.

## Examples

### Basic Examples

```ts
waringYuleDist(3).pmf(0); // => 0.75
waringYuleDist(3).mean; // => 0.5
```

## See Also

[`geometricDist`](../g/geometricDist.md), [`yuleSimonDist`](../w-z/yuleSimonDist.md), [`betaDist`](../a-b/betaDist.md), and [`logSeriesDist`](../k-l/logSeriesDist.md).
