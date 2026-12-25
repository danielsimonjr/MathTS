# envspectrum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/averages-and-envelopes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/averages-and-envelopes.ts)

**Surfaces:** functions export

**Usage**

```ts
envspectrum(x: SignalInput, fs: number, opts?: EnvspectrumOptions): EnvspectrumResult
```

**See Also:** [`tsa`](../t/tsa.md)
<!-- END GENERATED -->

Envelope spectrum of a vibration signal.

## Details

- `envspectrum(x, fs, opts?)` demodulates the amplitude envelope (`method: 'hilbert'` or `'demod'`) inside the `band` (default `[fs / 4, 3 fs / 8]` with the order-`filterOrder` bandpass) and returns `{ spectrum, frequencies, envelope }`: the repetition rate of the impacts of a damaged bearing or gear (MATLAB `envspectrum`).

## Examples

### Basic Examples

```ts
const e = envspectrum([0, 1, 0, -1, 0, 1, 0, -1], 8);
e.frequencies.length; // => 5
```

## See Also

[`envelope`](../e/envelope.md) is the envelope of the whole band, and [`tsa`](../t/tsa.md) averages the rotations first.
