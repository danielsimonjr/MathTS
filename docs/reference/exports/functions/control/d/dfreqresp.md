# dfreqresp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
dfreqresp(system: LtiModelInput, w?: ControlVectorInput, n = 10000, whole = false): FreqRespResult
```

**See Also:** [`allmargin`](../a-c/allmargin.md) · [`bode`](../a-c/bode.md) · [`controlFreqs`](../a-c/controlFreqs.md) · [`dbode`](dbode.md) · [`freqresp`](../e-h/freqresp.md) · [`margin`](../l-m/margin.md)
<!-- END GENERATED -->

Complex frequency response of a discrete-time model, as `scipy.signal.dfreqresp` computes it.

## Details

- Frequencies are in radians per sample, and the default grid spans `[0, pi)` or `[0, 2pi)` when `whole` is `true`.
- `n` sets the number of points and defaults to `10000`.
- Returns `{ w, H }`, the frequencies and the complex responses.
- A continuous-time model, or one that is not single-input single-output, throws `RangeError`.

## Examples

### Basic Examples

```ts
const r = dfreqresp(dlti([0.5], [1, -0.5], { dt: 0.1 }), [0.1, 0.5, 1.0]);
r.w; // => [0.1,0.5,1]
r.H.length; // => 3
```

## See Also

[`freqresp`](../e-h/freqresp.md), [`dbode`](dbode.md), [`dlti`](dlti.md).
