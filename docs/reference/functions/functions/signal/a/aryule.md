# aryule

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/levinson-durbin.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/levinson-durbin.ts)

**Surfaces:** functions export

**Usage**

```ts
aryule(x: SignalInput, p: number): ArModel
```

**See Also:** [`levinson`](../l/levinson.md) · [`lpc`](../l/lpc.md) · [`rlevinson`](../r-1/rlevinson.md) · [`schurrc`](../s-1/schurrc.md) · [`yulew`](../w-y/yulew.md)
<!-- END GENERATED -->

Autoregressive model by the Yule–Walker method.

## Details

- `aryule(x, p)` fits the autocorrelation (Yule–Walker) model of `x` of order `p`: the biased autocorrelation estimate enters the Levinson–Durbin recursion.
- The order runs from 0 to less than the signal length.
- The result is `{ a, e, k }` with `a[0] = 1`; the filter is always minimum phase.

## Examples

### Basic Examples

```ts
const m = aryule([1, 2, 3, 4], 1);
m.a; // => [1, -2 / 3]
m.e; // => 4.166666666666667
```

## See Also

[`lpc`](../l/lpc.md) is the filter without the reflection coefficients, [`levinson`](../l/levinson.md) takes a given autocorrelation, and [`pyulear`](../p-2/pyulear.md) is the spectrum of this model.
