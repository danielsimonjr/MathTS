# prony

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/rational-fit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/rational-fit.ts)

**Surfaces:** functions export

**Usage**

```ts
prony(h: SignalInput, nb: number, na: number): RationalFilter
```

**See Also:** [`invfreqs`](../i-3/invfreqs.md) · [`invfreqz`](../i-3/invfreqz.md) · [`stmcb`](../s-2/stmcb.md)
<!-- END GENERATED -->

IIR filter whose impulse response matches `h` by Prony's method.

## Details

- `prony(h, nb, na)` fits `B(z) / A(z)` so the first `nb + 1` samples of the response match exactly; the denominator is the least-squares fit of the tail.
- The orders run from 0; a short response is padded with zeros.
- The result is `{ b, a }` with `a[0] = 1`.

## Examples

### Basic Examples

```ts
const f = prony([1, 0.5, 0.25, 0.125], 0, 1);
f.a; // => [1, -0.5]
f.b; // => [1]
```

## See Also

[`stmcb`](../s-2/stmcb.md) refines the fit on the output error, and [`invfreqz`](../i-3/invfreqz.md) fits a frequency response instead.
