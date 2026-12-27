# bandpass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
bandpass(x: Vec, fpass: readonly [number, number], fs?: number, opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false; }): number[]
bandpass(x: Vec, fpass: readonly [number, number], opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false; }): number[]
bandpass(x: Vec, fpass: readonly [number, number], fs: number, opts: BandFilterOptions & { returnFilter: true; }): BandFilterWithDesignResult
bandpass(x: Vec, fpass: readonly [number, number], opts: BandFilterOptions & { returnFilter: true; }): BandFilterWithDesignResult
```

**See Also:** [`bandstop`](bandstop.md) · [`designfilt`](../d-2/designfilt.md) · [`digitalFilter`](../d-2/digitalFilter.md) · [`filtord`](../f-1/filtord.md) · [`highpass`](../g-h/highpass.md) · [`lowpass`](../l/lowpass.md)
<!-- END GENERATED -->

Zero-phase bandpass filter from one call.

## Details

- `bandpass(x, fpass, fs?, opts?)` filters the signal with a steepness-controlled bandpass of the two edges `fpass = [f1, f2]` in Hz when `fs` is specified. Without `fs`, the edges are fractions of Nyquist and must satisfy `0 < f1 < f2 < 1`.
- Options: `impulseResponse`, `steepness`, `stopbandAttenuation` and `returnFilter` as for `lowpass`.

## Examples

### Basic Examples

The chosen band includes a cosine at half the Nyquist frequency. Check how the filter passes that tone at its central peak.

```ts
const tone = Array.from({ length: 256 }, (_, i) => Math.cos((Math.PI * i) / 2));
const filtered = bandpass(tone, [0.25, 0.6]);
Math.abs(filtered[128]) > 0.95; // => true
```

## See Also

[`bandstop`](bandstop.md) removes the band instead, and [`lowpass`](../l/lowpass.md) and [`highpass`](../g-h/highpass.md) are the one-edge filters.
