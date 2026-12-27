# hoytDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/radial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/radial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
hoytDist(q: number, omega?: number): Distribution
```

**See Also:** [`beckmannDist`](../a-b/beckmannDist.md)
<!-- END GENERATED -->

Hoyt distribution (Nakagami-q): the length of a zero-mean binormal vector.

## Details

- The shape `q` lies in `(0, 1]` and `omega > 0` is the mean square.
- The coordinates are independent with standard deviations in the ratio `q`.
- `q = 1` is a Rayleigh law.

## Examples

### Basic Examples

```ts
hoytDist(1, 2).cdf(1); // => 0.3934693402873666
hoytDist(1, 2).mean; // => 1.2533141373155003
```

## See Also

[`rayleighDist`](../r/rayleighDist.md), [`riceDist`](../r/riceDist.md), [`beckmannDist`](../a-b/beckmannDist.md), and [`nakagamiDist`](../n-o/nakagamiDist.md).
