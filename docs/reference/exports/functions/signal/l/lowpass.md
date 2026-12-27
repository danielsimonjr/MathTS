# lowpass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
lowpass(x: Vec, fpass: number, fs?: number, opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false; }): number[]
lowpass(x: Vec, fpass: number, opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false; }): number[]
lowpass(x: Vec, fpass: number, fs: number, opts: BandFilterOptions & { returnFilter: true; }): BandFilterWithDesignResult
lowpass(x: Vec, fpass: number, opts: BandFilterOptions & { returnFilter: true; }): BandFilterWithDesignResult
```

**See Also:** [`bandpass`](../b-1/bandpass.md) · [`bandstop`](../b-1/bandstop.md) · [`designfilt`](../d-2/designfilt.md) · [`digitalFilter`](../d-2/digitalFilter.md) · [`filtord`](../f-1/filtord.md) · [`highpass`](../g-h/highpass.md)
<!-- END GENERATED -->

Zero-phase lowpass filter from one call.

## Details

- `lowpass(x, fpass, fs?, opts?)` filters the signal with a steepness-controlled lowpass and undoes the phase (the MATLAB one-call band filters).
- With sample rate `fs` in Hz, the edge `fpass` must lie strictly between 0 and `fs / 2`. Omit `fs` to give the edge as a fraction of Nyquist between 0 and 1.
- Options: `impulseResponse` `'auto'` (default), `'fir'` or `'iir'`; `steepness` in `[0.5, 1)` (default 0.85); `stopbandAttenuation` in dB (default 60); and `returnFilter: true` to get `{ y, filter }`.

## Examples

### Basic Examples

A cosine at half the Nyquist frequency lies above the passband. Check the attenuation near the middle of the record to avoid edge effects.

```ts
const tone = Array.from({ length: 256 }, (_, i) => Math.cos((Math.PI * i) / 2));
const filtered = lowpass(tone, 0.3);
Math.abs(filtered[128]) < 0.01; // => true
```

### Scope

```ts
const r = lowpass([0, 1, 0, -1], 0.2, 2, { returnFilter: true });
r.y.length; // => 4
r.filter.sampleRate; // => 2
```

## See Also

[`highpass`](../g-h/highpass.md), [`bandpass`](../b-1/bandpass.md) and [`bandstop`](../b-1/bandstop.md) are the other one-call filters.
