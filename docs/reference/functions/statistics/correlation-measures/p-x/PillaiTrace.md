# PillaiTrace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
PillaiTrace(a: AssocNumericSeq | AssocNumericMatrix, b: AssocNumericSeq | AssocNumericMatrix): number
PillaiTrace(manova: PillaiManovaInput): PillaiManovaResult
```

**See Also:** [`GoodmanKruskalGamma`](../a-n/GoodmanKruskalGamma.md) · [`HoeffdingD`](../a-n/HoeffdingD.md) · [`contingtbl`](../a-n/contingtbl.md) · [`kendltau`](../a-n/kendltau.md) · [`kendltau2`](../a-n/kendltau2.md) · [`kendtau`](../a-n/kendtau.md) · [`kendtau2`](../a-n/kendtau2.md) · [`pareto`](pareto.md)
<!-- END GENERATED -->

Pillai's trace of linear dependence, or the MANOVA form over the `H` and `E` matrices.

## Details

- `PillaiTrace(m1, m2)` computes `tr(S11^-1 S12 S22^-1 S21)` (for two vectors, the squared correlation); `PillaiTrace({ H, E, dfH?, dfE? })` adds the approximate F and its p-value.

## Examples

### Basic Examples

```ts
PillaiTrace([1, 2, 3], [2, 4, 6]); // => 1
```

## See Also

[`hotellingT2`](../../tests-of-significance/a-p/hotellingT2.md) is the mean-shift form.
