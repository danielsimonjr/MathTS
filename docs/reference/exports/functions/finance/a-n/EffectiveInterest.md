# EffectiveInterest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/cashflows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/cashflows.ts)

**Surfaces:** functions export

**Usage**

```ts
EffectiveInterest(rateSpec: number, compoundingInterval?: number): number
EffectiveInterest(rateSpec: readonly number[] | Float64Array): number
EffectiveInterest(rateSpec: readonly number[] | Float64Array, compoundingInterval: number): number[]
EffectiveInterest(rateSpec: number | readonly number[] | Float64Array, compoundingInterval?: number): number | number[]
```

**See Also:** [`eff`](eff.md) · [`fvadj`](fvadj.md) · [`fvc`](fvc.md) · [`irr`](irr.md) · [`mirr`](mirr.md) · [`nom`](nom.md) · [`npv`](npv.md)
<!-- END GENERATED -->

Wolfram-compatible effective interest rate conversion (`EffectiveInterest`).

## Details

- `EffectiveInterest(r, q)` with `q > 0` converts a nominal rate to `(1 + r·q)^(1/q) − 1`; `q = 0` is continuous (`expm1(r)`).
- With a scalar and no `q`, returns `r`; with a schedule and no `q`, returns the compounded average growth rate (CAGR).

## Examples

### Basic Examples

```ts
EffectiveInterest(0.06, 1 / 12); // => 0.06167781186449956
EffectiveInterest([0.05, 0.1]); // => 0.07470926301023385
```

## See Also

[`eff`](eff.md), [`nom`](nom.md), and [`crate`](crate.md).
