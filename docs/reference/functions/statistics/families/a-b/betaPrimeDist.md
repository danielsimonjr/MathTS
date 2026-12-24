# betaPrimeDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
betaPrimeDist(a: number, b: number, scale?: number, power?: number): Distribution
```

**See Also:** [`alphaDist`](alphaDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md) · [`generalizedGammaDist`](../g/generalizedGammaDist.md)
<!-- END GENERATED -->

Beta prime distribution (beta distribution of the second kind).

## Details

- The shapes `a > 0` and `b > 0` must be positive; `scale` and `power` positive.
- The density is proportional to `(x/scale)^(power a - 1) (1 + (x/scale)^power)^(-a-b)`.
- The mean is `scale B(a + 1/power, b - 1/power)/B(a, b)` for `b > 1/power`.

## Examples

### Basic Examples

```ts
betaPrimeDist(2, 4).mean; // => 0.666666666666668
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`fDist`](../e-f/fDist.md), [`dagumDist`](../c-d/dagumDist.md), and [`gammaDist`](../g/gammaDist.md).
