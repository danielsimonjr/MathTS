# lpc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/levinson-durbin.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/levinson-durbin.ts)

**Surfaces:** functions export

**Usage**

```ts
lpc(x: SignalInput, p?: number): LpcResult
```

**See Also:** [`aryule`](../a/aryule.md) · [`levinson`](levinson.md) · [`rlevinson`](../r-1/rlevinson.md) · [`schurrc`](../s-1/schurrc.md) · [`yulew`](../w-y/yulew.md)
<!-- END GENERATED -->

Linear prediction filter by the autocorrelation method.

## Details

- `lpc(x, p?)` fits the Yule–Walker model of `x` and returns `{ a, e }`: the prediction-error filter with `a[0] = 1` and the error power `e` (the `g` of MATLAB `lpc`).
- The order defaults to `x.length - 1`.
- It is the filter of `aryule` without the reflection coefficients.

## Examples

### Basic Examples

```ts
const m = lpc([1, 2, 3, 4], 1);
m.a; // => [1, -2 / 3]
m.e; // => 4.166666666666667
```

## See Also

[`aryule`](../a/aryule.md) also returns the reflection coefficients, and [`levinson`](levinson.md) takes a given autocorrelation sequence.
