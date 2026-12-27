# gibratDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
gibratDist(loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md)
<!-- END GENERATED -->

Gibrat distribution: the log-normal law with log mean 0 and log standard deviation 1.

## Details

- The location `loc` is finite and the scale positive; the scale is the median for `loc = 0`.

## Examples

### Basic Examples

```ts
gibratDist().mean; // => 1.6487212707001282
```

## See Also

[`logNormalDist`](../k-l/logNormalDist.md), [`normalDist`](../n-o/normalDist.md), [`logLogisticDist`](../k-l/logLogisticDist.md), and [`gumbelDist`](../g/gumbelDist.md).
