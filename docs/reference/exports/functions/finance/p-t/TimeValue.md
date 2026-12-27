# TimeValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/wolfram-tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/wolfram-tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeValue(instrument: TimeValueInstrument, rate: TimeValueRate, time: TimeValueTimeInput = 0): number
```

**See Also:** [`Annuity`](../a-n/Annuity.md) · [`AnnuityDue`](../a-n/AnnuityDue.md) · [`Cashflow`](../a-n/Cashflow.md)
<!-- END GENERATED -->

Wolfram-style time value of a lump sum, `Annuity`, `AnnuityDue`, or `Cashflow` at a valuation time.

## Details

- The instrument is a scalar, an `Annuity`/`AnnuityDue` descriptor, or a `Cashflow` schedule.
- `rate` is a scalar effective rate, a unit-period rate schedule, or a force-of-interest function `(t) => delta(t)`.
- `time` is a valuation time or a `[valuationTime, referenceTime]` tuple.

## Examples

### Basic Examples

```ts
TimeValue(100, 0.06, 5); // => 133.82255776
```

### Scope

```ts
TimeValue(Annuity(1000, 10), 0.06, 0); // => 7360.087051414697
TimeValue(AnnuityDue(1000, 10), 0.06, 0); // => 7801.692274499579
TimeValue(Cashflow([-1000, 600, 600]), 0.08, 0); // => 69.95884773662556
```

## See Also

[`Annuity`](../a-n/Annuity.md), [`AnnuityDue`](../a-n/AnnuityDue.md), [`Cashflow`](../a-n/Cashflow.md), and [`pv`](pv.md).
