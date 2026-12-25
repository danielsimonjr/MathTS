# levinson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/levinson-durbin.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/levinson-durbin.ts)

**Surfaces:** functions export

**Usage**

```ts
levinson(r: SignalInput, p?: number): ArModel
```

**See Also:** [`aryule`](../a/aryule.md) · [`lpc`](lpc.md) · [`rlevinson`](../r-1/rlevinson.md) · [`schurrc`](../s-1/schurrc.md) · [`yulew`](../w-y/yulew.md)
<!-- END GENERATED -->

Levinson–Durbin recursion on an autocorrelation sequence.

## Details

- `levinson(r, p?)` solves the Yule–Walker equations of the autocorrelation `r` at the lags `0, 1, …` to the order `p` (default `r.length - 1`).
- `r[0]` is the power; the order runs from 0 to `r.length - 1`.
- The result is `{ a, e, k }` with the prediction-error filter `[1, a1, …, ap]`, the error power, and the reflection coefficients `[k1, …, kp]`.
- An error power of exactly 0 means the order so far predicts the sequence exactly; the remaining coefficients are then 0.

## Examples

### Basic Examples

```ts
const m = levinson([1, 0.5, 0.25]);
m.a; // => [1, -0.5, 0]
m.e; // => 0.75
m.k; // => [-0.5, 0]
```

## See Also

[`schurrc`](../s-1/schurrc.md) gives the reflection coefficients alone, [`rlevinson`](../r-1/rlevinson.md) is the reverse recursion, and [`aryule`](../a/aryule.md) estimates the autocorrelation from a signal.
