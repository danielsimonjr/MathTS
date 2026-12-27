# pertDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
pertDist(min: number, mode: number, max: number, lambda?: number): Distribution
```

**See Also:** [`kumaraswamyDist`](../k-l/kumaraswamyDist.md) · [`powerFunctionDist`](powerFunctionDist.md) · [`symmetricBetaDist`](../s/symmetricBetaDist.md) · [`trapezoidalDist`](../t-v/trapezoidalDist.md) · [`uniformSumDist`](../t-v/uniformSumDist.md) · [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md) · [`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md)
<!-- END GENERATED -->

(Modified) PERT distribution: a beta law on `[min, max]` with a weighted mode.

## Details

- `min`, `mode` and `max` must be finite with `min < max` and `mode` in `[min, max]`; `lambda >= 0`.
- The mean is `(min + lambda*mode + max)/(lambda + 2)`.
- `lambda = 4` (the default) is the classical PERT law.

## Examples

### Basic Examples

```ts
pertDist(0, 2, 10).mean; // => 3
pertDist(0, 2, 10).variance; // => 3
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`triangularDist`](../t-v/triangularDist.md), [`trapezoidalDist`](../t-v/trapezoidalDist.md), and [`uniformDist`](../t-v/uniformDist.md).
