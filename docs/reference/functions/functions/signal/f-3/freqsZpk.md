# freqsZpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/zpk-responses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/zpk-responses.ts)

**Surfaces:** functions export

**Usage**

```ts
freqsZpk(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, worN: number | RealVec | VectorMatrix = 200): SystemFreqResponse
```

**See Also:** [`findfreqs`](../f-1/findfreqs.md) · [`freqzZpk`](freqzZpk.md) · [`sos2zpk`](../s-2/sos2zpk.md)
<!-- END GENERATED -->

Analog frequency response of a zero-pole-gain filter.

## Details

- `freqsZpk(z, p, k, worN?)` evaluates `H(jw) = k Π (jw - z) / Π (jw - p)` on a logarithmic grid of 200 points or the given frequencies, matching `scipy.signal.freqs_zpk`.
- The result is `{ w, h }` with the complex response `h`.

## Examples

### Basic Examples

```ts
const r = freqsZpk([], [1, 1], 1);
r.h.length; // => 200
r.h[0].im; // => 0.01999600059992001
```

## See Also

[`freqs`](freqs.md) is the transfer-function form.
