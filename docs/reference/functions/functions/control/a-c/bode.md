# bode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
bode(system: LtiModelInput, w?: ControlVectorInput, n = 100): BodeResult
```

**See Also:** [`allmargin`](allmargin.md) · [`controlFreqs`](controlFreqs.md) · [`dbode`](../d/dbode.md) · [`dfreqresp`](../d/dfreqresp.md) · [`freqresp`](../e-h/freqresp.md) · [`margin`](../l-m/margin.md)
<!-- END GENERATED -->

Bode magnitude in decibels and unwrapped phase in degrees.

## Details

- `w` is in rad/s for a continuous model and also in rad/s for a discrete model, which is evaluated at `z = exp(j w dt)`.
- `n` sets the number of log-spaced frequencies when `w` is omitted and defaults to `100`.
- Returns `{ w, mag, phase }`.
- A first-order system reports `-3.0103` dB and `-45` degrees at its corner frequency.
- A non-single-input single-output model throws `RangeError`.

## Examples

### Basic Examples

```ts
const b = bode(tf([1], [1, 1]), [0.1, 1, 10]);
b.w; // => [0.1,1,10]
Math.round(b.mag[1] * 1e6) / 1e6; // => -3.0103
Math.round(b.phase[1] * 1e6) / 1e6; // => -45
```

## See Also

[`dbode`](../d/dbode.md), [`freqresp`](../e-h/freqresp.md), [`sigma`](../s-1/sigma.md), [`nichols`](../n-o/nichols.md).
