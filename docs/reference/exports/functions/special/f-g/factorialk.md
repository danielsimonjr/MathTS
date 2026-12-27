# factorialk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
factorialk(n: number, k: number, options?: FactorialkOptions & { exact?: false }): number
factorialk(n: number, k: number, options: FactorialkOptions & { exact: true }): bigint
factorialk(n: number | Complex, k: number | Complex, options: FactorialkOptions & { extend: 'complex' }): number | Complex
factorialk(n: number | Complex, k: number | Complex, options: FactorialkOptions = {}): number | bigint | Complex
```

**See Also:** [`boxcox1p`](../b/boxcox1p.md) · [`boxcoxTransform`](../b/boxcoxTransform.md) · [`cosdg`](../c/cosdg.md) · [`cosm1`](../c/cosm1.md) · [`cotdg`](../c/cotdg.md) · [`ellipkm1`](../e/ellipkm1.md) · [`exp10`](../e/exp10.md) · [`exprel`](../e/exprel.md)
<!-- END GENERATED -->

Multifactorial of order `k`: `n * (n - k) * (n - 2k) * ...` down to the last positive factor.

## Details

- `k = 1` is the factorial and `k = 2` the double factorial. `n < 0` returns `0`, matching SciPy.
- With `{ exact: true }` the product is the exact `bigint` (integer arguments only). Non-integer `n` or `k` in this mode throws.
- With `{ extend: 'complex' }` the call evaluates the analytic extension `k^((n-1)/k) Gamma(n/k + 1) / Gamma(1/k + 1)` for real or complex `n` and `k`; this agrees with the multifactorial only when `n = 1 (mod k)`.

## Examples

### Basic Examples

```ts
factorialk(7, 3); // => 28
factorialk(8, 2); // => 384
factorialk(100, 3, { exact: true }); // => 174548867015437739741494347897360069928419328000000000n
```

### Scope

```ts
factorialk(1.5, 2.7, { extend: 'complex' }); // => 1.2019432583989635
factorialk(-0.5, 1, { extend: 'complex' }); // => 1.772453850905515
```

## See Also

[`factorial`](../../../statistics/counting/b-s/factorial.md) uses a step size of one.
