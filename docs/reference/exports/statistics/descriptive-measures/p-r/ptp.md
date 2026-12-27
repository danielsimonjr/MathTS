# ptp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
ptp(x: Vec | VectorMatrix, opts: NaNPolicyOptions): number
ptp(x: object, opts: PtpOptions): unknown
ptp(x: Vec | VectorMatrix, opts?: NaNPolicyOptions): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`sem`](../s/sem.md)
<!-- END GENERATED -->

Peak-to-peak of a sample: maximum − minimum (NumPy `ptp`).

## Details

- A vector gives a number; `{ axis, keepdims, where, out }` reduce an array of any rank, and `axis: null` reduces all of it.
- `{ skipNaN: true }` omits NaN entries.
- An empty input returns `NaN`.

## Examples

### Basic Examples

```ts
ptp([1, 5, 9]); // => 8
ptp(
  [
    [1, 5],
    [2, 9],
  ],
  { axis: 1 }
); // => [4, 7]
```

## See Also

[`bounds`](../_-c/bounds.md) returns the pair `[min, max]`, and so does [`MinMax`](../m-o/MinMax.md).
