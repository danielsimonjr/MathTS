# freqresp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
freqresp(system: LtiModelInput, w?: ControlVectorInput, n = 10000): FreqRespResult
```

**See Also:** [`allmargin`](../a-c/allmargin.md) · [`bode`](../a-c/bode.md) · [`controlFreqs`](../a-c/controlFreqs.md) · [`dbode`](../d/dbode.md) · [`dfreqresp`](../d/dfreqresp.md) · [`margin`](../l-m/margin.md)
<!-- END GENERATED -->

Complex frequency response of a continuous-time model at the frequencies `jw`.

## Details

- `w` is in rad/s, and `n` sets the number of log-spaced frequencies when `w` is omitted and defaults to `10000`.
- Returns `{ w, H }`, the frequencies and the complex responses.
- A discrete-time model, or one that is not single-input single-output, throws `RangeError`.
- [`controlFreqs`](../a-c/controlFreqs.md) takes polynomial coefficients instead of a model.

## Examples

### Basic Examples

```ts
const r = freqresp(lti([1], [1, 1]), [0.1, 1, 10]);
r.w; // => [0.1,1,10]
r.H.length; // => 3
```

## See Also

[`controlFreqs`](../a-c/controlFreqs.md), [`dfreqresp`](../d/dfreqresp.md), [`evalfr`](evalfr.md), [`frd`](frd.md).
