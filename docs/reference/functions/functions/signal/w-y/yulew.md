# yulew

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/levinson-durbin.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/levinson-durbin.ts)

**Surfaces:** functions export

**Usage**

```ts
yulew(v: SignalInput, n: number): number[]
```

**See Also:** [`aryule`](../a/aryule.md) · [`levinson`](../l/levinson.md) · [`lpc`](../l/lpc.md) · [`rlevinson`](../r-1/rlevinson.md) · [`schurrc`](../s-1/schurrc.md)
<!-- END GENERATED -->

Yule–Walker linear predictor coefficients.

## Details

- `yulew(v, n)` fits the order-`n` Yule–Walker predictor of `v` (`1 <= n < v.length`) and returns the prediction-error filter `[1, a1, …, an]`.
- It is the filter of `aryule` alone.

## Examples

### Basic Examples

```ts
yulew([1, 2, 3, 4], 1); // => [1, -2 / 3]
```

## See Also

[`aryule`](../a/aryule.md) returns the model with the error power and the reflection coefficients.
