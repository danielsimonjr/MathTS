# DayCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/calendar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/calendar.ts)

**Surfaces:** functions export

**Usage**

```ts
DayCount(date1: FinanceDateInput, date2: FinanceDateInput, conventionOrDayType: DayCountSpec = 'All', options?: BusinessDayOptions): number
```

**See Also:** [`BusinessDayQ`](BusinessDayQ.md)
<!-- END GENERATED -->

Day count between two dates under a financial day-count convention or Wolfram day type.

## Details

- Day-count conventions (`'ACT/ACT'`, `'ACT/360'`, `'ACT/365'`, `'30/360 US'`, `'30E/360'`, ...) return a signed year fraction.
- Wolfram day types (`'All'`, `'BusinessDay'`, `'Weekday'`, `'Weekend'`, `'Holiday'`, ...) return a signed integer day count.

## Examples

### Basic Examples

```ts
DayCount('2024-01-01', '2024-07-01', 'ACT/360'); // => 0.5055555555555555
DayCount('2024-01-01', '2024-07-01', '30/360 US'); // => 0.5
```

### Scope

```ts
DayCount('2024-07-01', '2024-07-08', 'BusinessDay'); // => 4
DayCount('2024-01-01', '2024-07-01'); // => 182
```

## See Also

[`BusinessDayQ`](BusinessDayQ.md).
