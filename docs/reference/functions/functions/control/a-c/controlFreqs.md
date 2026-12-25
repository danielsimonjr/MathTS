# controlFreqs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
controlFreqs(b: ControlVectorInput, a: ControlVectorInput, worN?: number | ControlVectorInput): FreqRespResult
```

**See Also:** [`allmargin`](allmargin.md) · [`bode`](bode.md) · [`dbode`](../d/dbode.md) · [`dfreqresp`](../d/dfreqresp.md) · [`freqresp`](../e-h/freqresp.md) · [`margin`](../l-m/margin.md)
<!-- END GENERATED -->

Frequency response of an analog transfer function, as `scipy.signal.freqs` computes it.

## Details

- The coefficients `b` and `a` are ordered highest power of `s` first.
- `worN` is an explicit frequency array in rad/s, or a count of log-spaced frequencies that defaults to `200`.
- Returns `{ w, H }`, the frequencies and the complex responses.
- This is a polynomial form, not a model; [`freqresp`](../e-h/freqresp.md) takes a model.

## Examples

### Basic Examples

```ts
const r = controlFreqs([1], [1, 1], [0, 1, 10]);
r.w; // => [0,1,10]
r.H.length; // => 3
```

## See Also

[`freqresp`](../e-h/freqresp.md), [`bode`](bode.md), [`dfreqresp`](../d/dfreqresp.md).
