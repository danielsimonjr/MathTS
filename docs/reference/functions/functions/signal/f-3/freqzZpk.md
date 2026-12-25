# freqzZpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/zpk-responses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/zpk-responses.ts)

**Surfaces:** functions export

**Usage**

```ts
freqzZpk(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, worN?: number | RealVec, optsOrWhole?: DigitalResponseOptions | boolean | 'whole' | 'half', fs?: number): SystemFreqResponse
```

**See Also:** [`findfreqs`](../f-1/findfreqs.md) · [`freqsZpk`](freqsZpk.md) · [`sos2zpk`](../s-2/sos2zpk.md)
<!-- END GENERATED -->

Digital frequency response of a zero-pole-gain filter.

## Details

- `freqzZpk(z, p, k, worN?, whole?, fs?)` evaluates `H(e^jw) = k Π (e^jw - z) / Π (e^jw - p)` on the grid, matching `scipy.signal.freqz_zpk`.
- The result is `{ w, h }`.

## Examples

### Basic Examples

```ts
freqzZpk([], [-0.5], 1, 3).w.length; // => 3
```

## See Also

[`freqz_sos`](freqz_sos.md) is the sections form.
