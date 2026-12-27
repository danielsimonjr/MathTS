# geometricDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/counting-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/counting-families.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricDist(p: number, options?: GeometricDistOptions): Distribution
```

**See Also:** [`bernoulliDist`](../a-b/bernoulliDist.md) · [`betaBinomialDist`](../a-b/betaBinomialDist.md)
<!-- END GENERATED -->

Geometric distribution of the wait for the first success.

## Details

- The success probability `p` lies in `(0, 1]`.
- By default it counts trials up to and including the first success (support `1, 2, ...`).
- With `{ failures: true }` it counts the failures before the success (support `0, 1, ...`).
- The mean is `(1-p)/p` (trials) or `(1-p)/p` (failures, same formula but shifted support).

## Examples

### Basic Examples

```ts
geometricDist(0.5).pmf(1); // => 0.5
geometricDist(0.5).mean; // => 2
geometricDist(0.5, { failures: true }).pmf(0); // => 0.5
```

## See Also

[`bernoulliDist`](../a-b/bernoulliDist.md), [`negativeBinomialDist`](../n-o/negativeBinomialDist.md), [`poissonDist`](../p-q/poissonDist.md), and [`discreteUniformDist`](../c-d/discreteUniformDist.md).
