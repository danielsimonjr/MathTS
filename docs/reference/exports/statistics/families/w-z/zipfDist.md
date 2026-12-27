# zipfDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/power-law-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/power-law-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
zipfDist(a: number, loc?: number): Distribution
```

**See Also:** [`logSeriesDist`](../k-l/logSeriesDist.md) · [`waringYuleDist`](waringYuleDist.md) · [`yuleSimonDist`](yuleSimonDist.md) · [`zipfianDist`](zipfianDist.md)
<!-- END GENERATED -->

Zipf (zeta) distribution.

## Details

- The exponent `a > 1` must be finite and above 1; `loc` is an integer shift.
- The mass is `k^-a / zeta(a)` at `k = 1, 2, ...`.
- Moments of order `n < a - 1` exist.

## Examples

### Basic Examples

```ts
zipfDist(2).pmf(1); // => 0.6079271018540269
zipfDist(2).mean; // => Infinity
```

## See Also

[`zipfianDist`](../w-z/zipfianDist.md), [`yuleSimonDist`](../w-z/yuleSimonDist.md), [`waringYuleDist`](../w-z/waringYuleDist.md), and [`logSeriesDist`](../k-l/logSeriesDist.md).
