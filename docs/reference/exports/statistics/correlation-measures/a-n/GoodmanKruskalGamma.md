# GoodmanKruskalGamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
GoodmanKruskalGamma(a: AssocNumericSeq, b: AssocNumericSeq): number
GoodmanKruskalGamma(a: AssocNumericMatrix, b?: AssocNumericMatrix): number[][]
```

**See Also:** [`HoeffdingD`](HoeffdingD.md) · [`PillaiTrace`](../p-x/PillaiTrace.md) · [`contingtbl`](contingtbl.md) · [`kendltau`](kendltau.md) · [`kendltau2`](kendltau2.md) · [`kendtau`](kendtau.md) · [`kendtau2`](kendtau2.md) · [`pareto`](../p-x/pareto.md)
<!-- END GENERATED -->

Goodman-Kruskal gamma `(P - Q) / (P + Q)` (the Wolfram name).

## Details

- `GoodmanKruskalGamma(x, y)` is the scalar of two vectors; a matrix gives the column-pair matrix, and two matrices the cross-column one.

## Examples

### Basic Examples

```ts
GoodmanKruskalGamma([1, 2, 3, 4, 5], [2, 4, 1, 5, 3]); // => 0.2
```

## See Also

[`goodmanKruskalGammaTest`](goodmanKruskalGammaTest.md) adds the significance.
