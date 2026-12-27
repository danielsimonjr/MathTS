# bandstop

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
bandstop(x: Vec, fstop: readonly [number, number], fs?: number, opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false; }): number[]
bandstop(x: Vec, fstop: readonly [number, number], opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false; }): number[]
bandstop(x: Vec, fstop: readonly [number, number], fs: number, opts: BandFilterOptions & { returnFilter: true; }): BandFilterWithDesignResult
bandstop(x: Vec, fstop: readonly [number, number], opts: BandFilterOptions & { returnFilter: true; }): BandFilterWithDesignResult
```

**See Also:** [`bandpass`](bandpass.md) · [`designfilt`](../d-2/designfilt.md) · [`digitalFilter`](../d-2/digitalFilter.md) · [`filtord`](../f-1/filtord.md) · [`highpass`](../g-h/highpass.md) · [`lowpass`](../l/lowpass.md)
<!-- END GENERATED -->

Zero-phase bandstop filter from one call.

## Details

- `bandstop(x, fstop, fs?, opts?)` filters the signal with a steepness-controlled bandstop that removes the band of the two edges `fstop = [f1, f2]` in Hz when `fs` is specified. Without `fs`, the edges are fractions of Nyquist and must satisfy `0 < f1 < f2 < 1`.
- Options: `impulseResponse`, `steepness`, `stopbandAttenuation` and `returnFilter` as for `lowpass`.

## Examples

### Basic Examples

The chosen band includes a cosine at half the Nyquist frequency. Check how the filter suppresses that tone at its central peak.

```ts
const tone = Array.from({ length: 256 }, (_, i) => Math.cos((Math.PI * i) / 2));
const filtered = bandstop(tone, [0.25, 0.6]);
Math.abs(filtered[128]) < 0.01; // => true
```

## See Also

[`bandpass`](bandpass.md) keeps the band instead.
