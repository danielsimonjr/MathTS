# nom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/cashflows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/cashflows.ts)

**Surfaces:** functions export

**Usage**

```ts
nom(effectiveRate: number, npery: number): number
```

**See Also:** [`EffectiveInterest`](EffectiveInterest.md) · [`eff`](eff.md) · [`fvadj`](fvadj.md) · [`fvc`](fvc.md) · [`irr`](irr.md) · [`mirr`](mirr.md) · [`npv`](npv.md)
<!-- END GENERATED -->

Nominal annual interest rate from an effective annual rate and compounding frequency.

## Details

- `nom(r, npery) = npery · ((1 + r)^(1/npery) − 1)`, matching Excel `NOMINAL`; the exact inverse of `eff`.
- `npery = Infinity` gives continuous compounding (`log1p(r)`).

## Examples

### Basic Examples

```ts
nom(0.06167781186449828, 12); // => 0.06
```

## See Also

[`eff`](eff.md), [`EffectiveInterest`](EffectiveInterest.md), and [`crate`](crate.md).
