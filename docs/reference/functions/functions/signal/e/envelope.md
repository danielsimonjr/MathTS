# envelope

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/envelopes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/envelopes.ts)

**Surfaces:** functions export

**Usage**

```ts
envelope(x: SignalInput, opts?: EnvelopeOptions): EnvelopeResult
```

**See Also:** [`bandpassEnvelope`](../b-1/bandpassEnvelope.md)
<!-- END GENERATED -->

Upper and lower envelope of a real signal.

## Details

- `envelope(x, opts?)` returns `{ upper, lower }` and their analytic-signal phase, matching MATLAB `envelope`.
- `method` is `'analytic'` (default, from the magnitude of the analytic signal), `'fir'` (a band-limited Hilbert transform), `'rms'` (a moving RMS window of `length`) or `'peak'` (peaks between zeros).

## Examples

### Basic Examples

```ts
const e = envelope([0, 1, 0, -1]);
e.upper.length; // => 4
```

## See Also

[`bandpassEnvelope`](../b-1/bandpassEnvelope.md) splits the signal into one band and its residual.
