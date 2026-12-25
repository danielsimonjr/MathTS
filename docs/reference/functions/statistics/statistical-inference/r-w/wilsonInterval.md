# wilsonInterval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/proportion-intervals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/proportion-intervals.ts)

**Surfaces:** functions export

**Usage**

```ts
wilsonInterval(successes: number, n: number, confidence?: number): { lower: number; upper: number; }
```

**See Also:** [`cohensKappa`](../a-e/cohensKappa.md) · [`newcombePairedInterval`](../f-q/newcombePairedInterval.md)
<!-- END GENERATED -->

Wilson score interval for a binomial proportion.

## Details

- `wilsonInterval(successes, n, confidence = 0.95)` returns `{ lower, upper }` around the observed proportion, with `z` the normal quantile at the confidence level.
- The bounds stay in `[0, 1]` by construction: the lower bound is exactly `0` at 0 successes and the upper is exactly `1` at `n` successes, where the Wald interval leaves the range.
- `n` must be a positive integer, `successes` an integer in `[0, n]`, and `confidence` in `(0, 1)`; violations throw a `RangeError`.

## Options

- `confidence` - the confidence level in `(0, 1)` (default `0.95`).

## Examples

### Basic Examples

```ts
wilsonInterval(8, 40); // => { lower: 0.10499989725437703, upper: 0.34757306346399497 }
```

### Degenerate Bounds

```ts
wilsonInterval(0, 10).lower; // => 0
wilsonInterval(10, 10).upper; // => 1
```

## See Also

[`newcombePairedInterval`](../f-q/newcombePairedInterval.md) carries this interval over a paired difference; [`multipleTest`](../f-q/multipleTest.md) adjusts a family of p-values.
