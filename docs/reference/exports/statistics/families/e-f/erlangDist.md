# erlangDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/lifetime-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/lifetime-families.ts)

**Surfaces:** functions export

**Usage**

```ts
erlangDist(k: number, rate?: number): Distribution
```

**See Also:** [`birnbaumSaundersDist`](../a-b/birnbaumSaundersDist.md) · [`burrDist`](../a-b/burrDist.md) · [`gompertzMakehamDist`](../g/gompertzMakehamDist.md) · [`inverseGammaDist`](../h-j/inverseGammaDist.md)
<!-- END GENERATED -->

Erlang distribution: the sum of `k` independent exponential waiting times.

## Details

- The number of stages `k` is a positive integer and the rate is positive.
- It is `gammaDist(k, rate)` with an integer shape.
- The mean is `k/rate`.

## Examples

### Basic Examples

```ts
erlangDist(3, 2).mean; // => 1.5
erlangDist(3, 2).pdf(1); // => 0.5413411329464501
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`exponentialDist`](../e-f/exponentialDist.md), [`hypoexponentialDist`](../h-j/hypoexponentialDist.md), and [`hyperexponentialDist`](../h-j/hyperexponentialDist.md).
