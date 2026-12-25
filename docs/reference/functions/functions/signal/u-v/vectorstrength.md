# vectorstrength

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/decibels.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/decibels.ts)

**Surfaces:** functions export

**Usage**

```ts
vectorstrength(events: SignalInput, period: number): VectorStrengthResult<number>
vectorstrength(events: SignalInput, period: SignalInput): VectorStrengthResult<number[]>
vectorstrength(events: SignalInput, period: number | SignalInput): VectorStrengthResult<number> | VectorStrengthResult<number[]>
```

**See Also:** [`db`](../d-1/db.md) · [`db2pow`](../d-1/db2pow.md) · [`enbw`](../e/enbw.md) · [`peak2rms`](../p-1/peak2rms.md) · [`pow2db`](../p-2/pow2db.md) · [`rssq`](../r-2/rssq.md)
<!-- END GENERATED -->

Vector strength of event times.

## Details

- `vectorstrength(events, period)` returns `{ strength, phase }`: the length and the angle of the mean of `exp(2π i t / period)` over the event times, matching SciPy `vectorstrength`.
- The period can be a number, or an array that gives its own analysis for each period.

## Examples

### Basic Examples

```ts
vectorstrength([0, 0.25, 0.5], 1).strength; // => 0.3333333333333334
```

## See Also

[`zerocrossrate`](../z/zerocrossrate.md) measures crossings instead of phase locking.
