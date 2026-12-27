# zipfianDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/power-law-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/power-law-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
zipfianDist(a: number, n: number, loc?: number): Distribution
```

**See Also:** [`logSeriesDist`](../k-l/logSeriesDist.md) · [`waringYuleDist`](waringYuleDist.md) · [`yuleSimonDist`](yuleSimonDist.md) · [`zipfDist`](zipfDist.md)
<!-- END GENERATED -->

Zipfian distribution: mass proportional to `k^-a` on `k = 1 .. n`.

## Details

- The exponent `a >= 0` and the number of points `n` a positive integer; `loc` an integer shift.
- `a = 0` gives the discrete uniform law.

## Examples

### Basic Examples

```ts
zipfianDist(1, 3).pmf(1); // => 0.5454545454545455
zipfianDist(1, 3).mean; // => 1.6363636363636365
```

## See Also

[`zipfDist`](../w-z/zipfDist.md), [`discreteUniformDist`](../c-d/discreteUniformDist.md), [`yuleSimonDist`](../w-z/yuleSimonDist.md), and [`logSeriesDist`](../k-l/logSeriesDist.md).
