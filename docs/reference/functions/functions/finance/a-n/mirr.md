# mirr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/cashflows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/cashflows.ts)

**Surfaces:** functions export

**Usage**

```ts
mirr(values: readonly number[] | Float64Array, financeRate: number, reinvestRate: number): number
```

**See Also:** [`EffectiveInterest`](EffectiveInterest.md) · [`eff`](eff.md) · [`fvadj`](fvadj.md) · [`fvc`](fvc.md) · [`irr`](irr.md) · [`nom`](nom.md) · [`npv`](npv.md)
<!-- END GENERATED -->

Modified internal rate of return with separate financing and reinvestment rates.

## Details

- Applies `financeRate` to negative flows and `reinvestRate` to positive flows.
- Matches Excel `MIRR` and `numpy_financial.mirr`.

## Examples

### Basic Examples

```ts
mirr([-120000, 39000, 30000, 21000, 37000, 46000], 0.1, 0.12); // => 0.12609413036590522
```

## See Also

[`irr`](irr.md), [`npv`](npv.md), and [`fvc`](fvc.md).
