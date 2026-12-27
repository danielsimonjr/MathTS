# burrDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/lifetime-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/lifetime-families.ts)

**Surfaces:** functions export

**Usage**

```ts
burrDist(alpha: number, c: number, k: number): Distribution
```

**See Also:** [`birnbaumSaundersDist`](birnbaumSaundersDist.md) · [`erlangDist`](../e-f/erlangDist.md) · [`gompertzMakehamDist`](../g/gompertzMakehamDist.md) · [`inverseGammaDist`](../h-j/inverseGammaDist.md)
<!-- END GENERATED -->

Burr type XII distribution.

## Details

- The scale `alpha` and shapes `c` and `k` must all be positive.
- The CDF is `1 - (1 + (x/alpha)^c)^(-k)`.
- `c = 1` is the Lomax law.

## Examples

### Basic Examples

```ts
burrDist(1, 2, 1).cdf(1); // => 0.5
```

## See Also

[`lomaxDist`](../k-l/lomaxDist.md), [`dagumDist`](../c-d/dagumDist.md), [`logLogisticDist`](../k-l/logLogisticDist.md), and [`mielkeDist`](../m/mielkeDist.md).
