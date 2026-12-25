# schurrc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/levinson-durbin.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/levinson-durbin.ts)

**Surfaces:** functions export

**Usage**

```ts
schurrc(r: SignalInput): SchurRecursionResult
```

**See Also:** [`aryule`](../a/aryule.md) · [`levinson`](../l/levinson.md) · [`lpc`](../l/lpc.md) · [`rlevinson`](../r-1/rlevinson.md) · [`yulew`](../w-y/yulew.md)
<!-- END GENERATED -->

Reflection coefficients by the Schur algorithm.

## Details

- `schurrc(r)` runs the Schur recursion on the autocorrelation `r` at the lags `0, 1, …`.
- It computes no filter coefficients, and gives the `k` and `e` of `levinson` for the order `r.length - 1`.
- The result is `{ k, e }`.

## Examples

### Basic Examples

```ts
schurrc([1, 0.5, 0.25]).k; // => [-0.5, 0]
```

## See Also

[`levinson`](../l/levinson.md) also returns the filter, and [`ac2rc`](../a/ac2rc.md) is the conversion with the zero-lag autocorrelation.
