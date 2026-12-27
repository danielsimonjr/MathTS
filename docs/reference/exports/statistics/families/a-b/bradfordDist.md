# bradfordDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
bradfordDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`anglitDist`](anglitDist.md) · [`arcsineDist`](arcsineDist.md) · [`argusDist`](argusDist.md) · [`cosineDist`](../c-d/cosineDist.md) · [`generalizedHalfLogisticDist`](../g/generalizedHalfLogisticDist.md)
<!-- END GENERATED -->

Bradford distribution on `[0, 1]`.

## Details

- The shape `c > 0` must be positive; `loc` finite and `scale` positive.
- The density is proportional to `1/(1 + c x)`.

## Examples

### Basic Examples

```ts
bradfordDist(3).cdf(1 / 3); // => 0.5
```

## See Also

[`powerFunctionDist`](../p-q/powerFunctionDist.md), [`logUniformDist`](../k-l/logUniformDist.md), [`paretoDist`](../p-q/paretoDist.md), and [`uniformDist`](../t-v/uniformDist.md).
