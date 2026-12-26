# TimeObject

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeObject(spec?: TimeObjectInput, opts?: TimeObjectOptions): TimeObjectValue
```

**See Also:** [`TakeLargestBy`](TakeLargestBy.md) · [`TakeSmallest`](TakeSmallest.md) · [`TakeSmallestBy`](TakeSmallestBy.md) · [`VSmooth`](VSmooth.md) · [`VarianceEstimatorFunction`](VarianceEstimatorFunction.md) · [`VariogramFunction`](VariogramFunction.md) · [`WatershedComponents`](../w-z/WatershedComponents.md) · [`Weights`](../w-z/Weights.md)
<!-- END GENERATED -->

A structured time-of-day value (`TimeObject` parity).

## Details

- Accepts `[hour, minute?, second?]`, an ISO time string (`"HH:MM[:SS[.fff]][Z|±HH:MM]"`), a `{ hour, minute?, second?, timeZone? }` record, or a `Date`; omitted, it is midnight.
- The value holds `hour`, `minute`, `second`, optional `timeZone`, and `totalSeconds`, with methods `toString`, `toSeconds`, `compare`, `add` (wraps modulo 24 h), and `diff`.
- `hour`/`minute` must be integers in range and `second` finite in `[0, 60)`.

## Examples

### Basic Examples

```ts
TimeObject([12, 15, 30]).toString(); // => '12:15:30'
TimeObject('09:05:07').hour; // => 9
TimeObject([12, 15, 30]).toSeconds(); // => 44130
```

### Scope

```ts
TimeObject('10:00').add(1800).toString(); // => '10:30:00'
TimeObject([12, 15, 30]).compare(TimeObject([12, 15, 31])); // => -1
```

## See Also

[`TimeSeries`](../../statistical-models/t-x/TimeSeries.md) pairs observations with their observation times.
