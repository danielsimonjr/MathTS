# newcombePairedInterval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/proportion-intervals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/proportion-intervals.ts)

**Surfaces:** functions export

**Usage**

```ts
newcombePairedInterval(table: { a: number; b: number; c: number; d: number; }, confidence?: number): { diff: number; lower: number; upper: number; }
```

**See Also:** [`cohensKappa`](../a-e/cohensKappa.md) · [`wilsonInterval`](../r-w/wilsonInterval.md)
<!-- END GENERATED -->

Newcombe (1998) method 10 interval for a paired difference of proportions.

## Details

- `newcombePairedInterval(table)` takes the paired counts `{ a, b, c, d }` (a: both positive, b: first only, c: second only, d: both negative) and returns `{ diff, lower, upper }` for the difference `(b - c)/n`, with Wilson intervals carried over the correlation `phi` of the table and the bounds clipped to `[-1, 1]`.
- The default confidence is 0.95.
- The cells must be non-negative integers with a positive total; otherwise a `RangeError` throws.

## Options

- `confidence` - the confidence level in `(0, 1)` (default `0.95`).

## Examples

### Basic Examples

```ts
newcombePairedInterval({ a: 10, b: 5, c: 3, d: 4 }); // => { diff: 0.09090909090909083, lower: -0.16479982468228965, upper: 0.3304541923098091 }
```

## See Also

[`wilsonInterval`](../r-w/wilsonInterval.md) is the single-proportion interval the method builds on; [`mcnemar`](mcnemar.md) tests the same table.
