# kendtau2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
kendtau2(x: AssocNumericSeq, y: AssocNumericSeq, opts?: KendallVariantOptions): KendallTau2Result
```

**See Also:** [`GoodmanKruskalGamma`](GoodmanKruskalGamma.md) · [`HoeffdingD`](HoeffdingD.md) · [`PillaiTrace`](../p-x/PillaiTrace.md) · [`contingtbl`](contingtbl.md) · [`kendltau`](kendltau.md) · [`kendltau2`](kendltau2.md) · [`kendtau`](kendtau.md) · [`pareto`](../p-x/pareto.md)
<!-- END GENERATED -->

Alias of `kendltau2`.

## Details

- `kendtau2(x, y, opts?)` is the same tau, z and p-value bundle as `kendltau2`.

## Examples

### Basic Examples

```ts
kendtau2([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]).tau; // => 1
```

## See Also

{kendltau2@correlation-measures} is the primary spelling.
