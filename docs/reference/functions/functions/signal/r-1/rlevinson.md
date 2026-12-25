# rlevinson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/levinson-durbin.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/levinson-durbin.ts)

**Surfaces:** functions export

**Usage**

```ts
rlevinson(a: SignalInput, e: number): RlevinsonResult
```

**See Also:** [`aryule`](../a/aryule.md) · [`levinson`](../l/levinson.md) · [`lpc`](../l/lpc.md) · [`schurrc`](../s-1/schurrc.md) · [`yulew`](../w-y/yulew.md)
<!-- END GENERATED -->

Reverse Levinson–Durbin recursion.

## Details

- `rlevinson(a, e)` steps the prediction-error filter `a` (scaled to `a[0] = 1`) down to order 0 and returns the autocorrelation whose order-`p` filter is `a`.
- The result is `{ r, u, k, e }`: the autocorrelation at the lags `0 … p`, the upper-triangular matrix `u` of the lower-order filters (column `j` holds the order-`j` filter in reverse), the reflection coefficients, and the error powers of the orders `1 … p`.
- With `R` the Toeplitz matrix of `r` and `D = diag([r[0], …, r[p]])`, `R^-1 = u D^-1 u^T`.

## Examples

### Basic Examples

```ts
const m = rlevinson([1, 0.5], 0.75);
m.r; // => [1, -0.5]
```

## See Also

[`levinson`](../l/levinson.md) is the forward recursion, and [`poly2ac`](../p-1/poly2ac.md) and [`poly2rc`](../p-1/poly2rc.md) are the conversion forms of it.
