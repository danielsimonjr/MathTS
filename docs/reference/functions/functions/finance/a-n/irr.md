# irr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/cashflows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/cashflows.ts)

**Surfaces:** functions export

**Usage**

```ts
irr(values: readonly number[] | Float64Array, guess = 0.1): number
```

**See Also:** [`EffectiveInterest`](EffectiveInterest.md) · [`eff`](eff.md) · [`fvadj`](fvadj.md) · [`fvc`](fvc.md) · [`mirr`](mirr.md) · [`nom`](nom.md) · [`npv`](npv.md)
<!-- END GENERATED -->

Internal rate of return for a series of regular periodic cash flows.

## Details

- Finds `r > -1` solving `sum values[i] / (1 + r)^i = 0` by safeguarded Newton-Raphson with a Brent fallback.
- Throws a `NumericError` when the cash flows lack a sign change or have no real root.

## Examples

### Basic Examples

```ts
irr([-1000, 400, 400, 400]); // => 0.0970102574032728
```

## See Also

[`mirr`](mirr.md), [`npv`](npv.md), and [`rate`](../p-t/rate.md).
