# bandpassEnvelope

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/envelopes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/envelopes.ts)

**Surfaces:** functions export

**Usage**

```ts
bandpassEnvelope(z: SignalInput, opts?: BandpassEnvelopeOptions): BandpassEnvelopeResult<number>
bandpassEnvelope(z: unknown, opts?: BandpassEnvelopeOptions): BandpassEnvelopeResult<number> | BandpassEnvelopeResult<Complex>
bandpassEnvelope(z: unknown, opts?: BandpassEnvelopeOptions): BandpassEnvelopeResult<number> | BandpassEnvelopeResult<Complex>
```

**See Also:** [`envelope`](../e/envelope.md)
<!-- END GENERATED -->

Envelope of a frequency band and its residual.

## Details

- `bandpassEnvelope(z, opts?)` returns `{ envelope, residual }`: the non-negative bins of the band of the real or complex signal, and the signal that remains, matching SciPy's `envelope` under the MATLAB-style `envelope` name here.

## Examples

### Basic Examples

```ts
const r = bandpassEnvelope([1, 2, 1, 2]);
Object.keys(r); // => ['envelope', 'residual']
```

## See Also

[`envelope`](../e/envelope.md) is the MATLAB envelope of the whole band.
