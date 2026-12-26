# fvc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/cashflows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/cashflows.ts)

**Surfaces:** functions export

**Usage**

```ts
fvc(rate: number, values: readonly number[] | Float64Array): number
```

**See Also:** [`EffectiveInterest`](EffectiveInterest.md) · [`eff`](eff.md) · [`fvadj`](fvadj.md) · [`irr`](irr.md) · [`mirr`](mirr.md) · [`nom`](nom.md) · [`npv`](npv.md)
<!-- END GENERATED -->

Future value of a series of regular periodic cash flows earning fixed interest `rate`.

## Details

- `fvc(rate, v) = sum v[i] · (1 + rate)^(n − 1 − i)`, matching PTC Mathcad `fvc`.
- Satisfies `fvc(rate, v) === npv(rate, v) · (1 + rate)^n`.

## Examples

### Basic Examples

```ts
fvc(0.05, [100, 100, 100]); // => 315.25
```

## See Also

[`npv`](npv.md), [`fv`](fv.md), and [`fvadj`](fvadj.md).
