# yuleSimonDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/power-law-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/power-law-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
yuleSimonDist(alpha: number, loc?: number): Distribution
```

**See Also:** [`logSeriesDist`](../k-l/logSeriesDist.md) · [`waringYuleDist`](waringYuleDist.md) · [`zipfDist`](zipfDist.md) · [`zipfianDist`](zipfianDist.md)
<!-- END GENERATED -->

Yule–Simon distribution.

## Details

- The shape `alpha > 0` must be positive; `loc` is an integer shift.
- The mass is `alpha B(k, alpha + 1)` at `k = 1, 2, ...`.
- It is `waringYuleDist(alpha)` shifted by 1.

## Examples

### Basic Examples

```ts
yuleSimonDist(1).pmf(2); // => 0.16666666666666669
```

## See Also

[`waringYuleDist`](../w-z/waringYuleDist.md), [`zipfDist`](../w-z/zipfDist.md), [`zipfianDist`](../w-z/zipfianDist.md), and [`logSeriesDist`](../k-l/logSeriesDist.md).
