# BusinessDayQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/calendar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/calendar.ts)

**Surfaces:** functions export

**Usage**

```ts
BusinessDayQ(date: FinanceDateInput, options?: BusinessDayOptions): boolean
```

**See Also:** [`DayCount`](DayCount.md)
<!-- END GENERATED -->

Test whether a date is a business day (not a weekend or a holiday).

## Details

- Accepts a JS `Date`, an ISO `'YYYY-MM-DD'` string, or a `[year, month, day]` tuple.
- Uses the US federal holiday calendar by default; also `'NYSE'`, `'UK'`, `'TARGET'`, `'None'`, plus custom `holidays` and `weekendDays`.

## Examples

### Basic Examples

```ts
BusinessDayQ('2024-07-04'); // => false
BusinessDayQ('2024-07-05'); // => true
BusinessDayQ([2024, 7, 6]); // => false
```

## See Also

[`DayCount`](DayCount.md).
