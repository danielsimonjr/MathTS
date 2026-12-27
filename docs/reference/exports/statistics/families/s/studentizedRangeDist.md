# studentizedRangeDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/studentized-range.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/studentized-range.ts)

**Surfaces:** functions export

**Usage**

```ts
studentizedRangeDist(k: number, df: number): Distribution
```

<!-- END GENERATED -->

Studentized range distribution.

## Details

- `k >= 2` is the number of groups and `df > 0` the degrees of freedom (`Infinity` for the range itself).
- It is the range of `k` independent standard normals divided by `sqrt(chi2(df)/df)`.

## Examples

### Basic Examples

```ts
studentizedRangeDist(3, 10).quantile(0.95); // => 3.876776750013183
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`chiSquaredDist`](../c-d/chiSquaredDist.md), [`tDist`](../t-v/tDist.md), and [`tukeyHSD`](../../statistical-inference/r-w/tukeyHSD.md).
