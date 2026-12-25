# wsst

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-scale/coherence-synchrosqueezing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-scale/coherence-synchrosqueezing.ts)

**Surfaces:** functions export

**Usage**

```ts
wsst(x: SignalInput, opts?: WsstOptions): WsstResult
```

**See Also:** [`wcoherence`](wcoherence.md)
<!-- END GENERATED -->

Wavelet synchrosqueezed transform.

## Details

- `wsst(x, opts?)` squeezes the continuous wavelet coefficients along the frequency axis onto the instantaneous ridge, so each component of the signal becomes a sharp line (MATLAB `wsst`, Daubechies, Lu and Wu 2011).
- The result is `{ re, im, frequencies }`; the sum of the real parts over all frequencies gives back the signal, except for its mean and what the frequency range cuts off.
- Options: `samplingFrequency` (default 1), `wavelet` (`'amor'` or `'bump'`), `voicesPerOctave` (default 32) and `extendSignal`.

## Examples

### Basic Examples

```ts
const s = wsst([0, 1, 0, -1], { samplingFrequency: 8 });
s.frequencies.length; // => 33
```

## See Also

[`tfridge`](../t/tfridge.md) traces the ridge instead of squeezing onto it.
