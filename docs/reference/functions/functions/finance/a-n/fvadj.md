# fvadj

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/cashflows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/cashflows.ts)

**Surfaces:** functions export

**Usage**

```ts
fvadj(principal: number, schedule: readonly number[] | Float64Array): number
```

**See Also:** [`EffectiveInterest`](EffectiveInterest.md) · [`eff`](eff.md) · [`fvc`](fvc.md) · [`irr`](irr.md) · [`mirr`](mirr.md) · [`nom`](nom.md) · [`npv`](npv.md)
<!-- END GENERATED -->

Future value of an initial principal under a schedule of compound periodic rates.

## Details

- `fvadj(principal, schedule) = principal · prod(1 + schedule[i])`, matching Excel `FVSCHEDULE`.
- An empty schedule returns `principal`.

## Examples

### Basic Examples

```ts
fvadj(1000, [0.05, 0.06, 0.04]); // => 1157.52
```

## See Also

[`fvc`](fvc.md), [`fv`](fv.md), and [`eff`](eff.md).
