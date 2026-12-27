# npv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/cashflows.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/cashflows.ts)

**Surfaces:** functions export

**Usage**

```ts
npv(rate: number, values: readonly number[] | Float64Array): number
```

**See Also:** [`EffectiveInterest`](EffectiveInterest.md) · [`eff`](eff.md) · [`fvadj`](fvadj.md) · [`fvc`](fvc.md) · [`irr`](irr.md) · [`mirr`](mirr.md) · [`nom`](nom.md)
<!-- END GENERATED -->

Net present value of a series of regular periodic cash flows discounted at `rate`.

## Details

- Uses the Excel `NPV` convention: `values[0]` occurs at the end of period 1.
- `npv(rate, v) = sum v[i] / (1 + rate)^(i + 1)`; an empty array yields `0`.

## Examples

### Basic Examples

```ts
npv(0.1, [-1000, 500, 600, 400]); // => 228.1264940919335
```

### Applications

Pay 1,000 today and receive 500, 600 and 400 at the next three year ends. At a 10% annual discount rate, subtract today’s payment separately because it needs no discount.

```ts
npv(0.1, [500, 600, 400]) - 1000; // => 250.93914350112686
```

## See Also

[`irr`](irr.md), [`mirr`](mirr.md), and [`fvc`](fvc.md).
