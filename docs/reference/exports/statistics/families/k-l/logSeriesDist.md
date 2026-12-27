# logSeriesDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/power-law-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/power-law-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
logSeriesDist(p: number, loc?: number): Distribution
```

**See Also:** [`waringYuleDist`](../w-z/waringYuleDist.md) · [`yuleSimonDist`](../w-z/yuleSimonDist.md) · [`zipfDist`](../w-z/zipfDist.md) · [`zipfianDist`](../w-z/zipfianDist.md)
<!-- END GENERATED -->

Logarithmic series distribution.

## Details

- The shape `p` lies in `(0, 1)`; `loc` is an integer shift.
- The mass is `-p^k/(k ln(1-p))` at `k = 1, 2, ...`.

## Examples

### Basic Examples

```ts
logSeriesDist(0.5).pmf(1); // => 0.7213475204444817
logSeriesDist(0.5).mean; // => 1.4426950408889634
```

## See Also

[`geometricDist`](../g/geometricDist.md), [`poissonDist`](../p-q/poissonDist.md), [`waringYuleDist`](../w-z/waringYuleDist.md), and [`zipfDist`](../w-z/zipfDist.md).
