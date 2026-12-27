# eff

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/cashflows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/cashflows.ts)

**Surfaces:** functions export

**Usage**

```ts
eff(nominalRate: number, npery: number): number
```

**See Also:** [`EffectiveInterest`](EffectiveInterest.md) · [`fvadj`](fvadj.md) · [`fvc`](fvc.md) · [`irr`](irr.md) · [`mirr`](mirr.md) · [`nom`](nom.md) · [`npv`](npv.md)
<!-- END GENERATED -->

Effective annual interest rate from a nominal annual rate and compounding frequency.

## Details

- `eff(r, npery) = (1 + r/npery)^npery − 1`, matching Excel `EFFECT`.
- `npery = Infinity` gives continuous compounding (`expm1(r)`).

## Examples

### Basic Examples

```ts
eff(0.06, 12); // => 0.06167781186449957
```

## See Also

[`nom`](nom.md), [`EffectiveInterest`](EffectiveInterest.md), and [`crate`](crate.md).
