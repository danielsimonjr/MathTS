# chiDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
chiDist(df: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`dagumDist`](dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md) · [`generalizedGammaDist`](../g/generalizedGammaDist.md)
<!-- END GENERATED -->

Chi distribution: the length of a vector of `df` independent standard normals.

## Details

- The degrees of freedom `df > 0` need not be an integer; `loc` finite and `scale` positive.
- It is the square root of `gammaDist(df/2, 1)` scaled by `sqrt(2)`.
- `chiDist(2)` is the Rayleigh law and `chiDist(3)` the Maxwell law.

## Examples

### Basic Examples

```ts
chiDist(3).mean; // => 1.5957691216057304
chiDist(3).variance; // => 0.4535209105296807
```

## See Also

[`chiSquaredDist`](../c-d/chiSquaredDist.md), [`rayleighDist`](../r/rayleighDist.md), [`maxwellDist`](../m/maxwellDist.md), and [`nakagamiDist`](../n-o/nakagamiDist.md).
