# kendtau

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/descriptive-p2-association.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/descriptive-p2-association.ts)

**Surfaces:** functions export

**Usage**

```ts
kendtau(x: AssocNumericSeq, y: AssocNumericSeq, opts?: KendallVariantOptions): number
```

**See Also:** [`GoodmanKruskalGamma`](GoodmanKruskalGamma.md) · [`HoeffdingD`](HoeffdingD.md) · [`PillaiTrace`](../p-x/PillaiTrace.md) · [`contingtbl`](contingtbl.md) · [`kendltau`](kendltau.md) · [`kendltau2`](kendltau2.md) · [`kendtau2`](kendtau2.md) · [`pareto`](../p-x/pareto.md)
<!-- END GENERATED -->

Alias of `kendltau`.

## Details

- `kendtau(x, y, opts?)` is the same coefficient and the same variant selector as `kendltau`.

## Examples

### Basic Examples

```ts
kendtau([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]); // => 1
```

## See Also

{kendltau@correlation-measures} is the primary spelling.
