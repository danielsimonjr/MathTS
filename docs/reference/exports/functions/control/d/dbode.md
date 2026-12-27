# dbode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
dbode(system: LtiModelInput, w?: ControlVectorInput, n = 100): BodeResult
```

**See Also:** [`allmargin`](../a-c/allmargin.md) · [`bode`](../a-c/bode.md) · [`controlFreqs`](../a-c/controlFreqs.md) · [`dfreqresp`](dfreqresp.md) · [`freqresp`](../e-h/freqresp.md) · [`margin`](../l-m/margin.md)
<!-- END GENERATED -->

Bode magnitude and phase of a discrete-time model, with the SciPy frequency convention.

## Details

- An input `w` is in rad/sample and the returned `w` is in rad/s, so it is the input divided by `dt`.
- `n` sets the number of frequency points when `w` is omitted and defaults to `100`.
- A continuous-time model throws `RangeError`, and so does a model that is not single-input single-output.
- Returns `{ w, mag, phase }`, with the magnitude in decibels and the phase in degrees.

## Examples

### Basic Examples

```ts
const r = dbode(dlti([0.5], [1, -0.5], { dt: 0.1 }), [0.1, 0.5, 1.0]);
r.mag.length; // => 3
Math.round(r.w[1] * 1e6) / 1e6; // => 5
```

## See Also

[`bode`](../a-c/bode.md), [`dfreqresp`](dfreqresp.md), [`dlti`](dlti.md).
