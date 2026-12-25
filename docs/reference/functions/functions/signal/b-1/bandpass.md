# bandpass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
bandpass(x: Vec, fpass: readonly [number, number], fs?: number, opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }): number[]
bandpass(x: Vec, fpass: readonly [number, number], opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }): number[]
bandpass(x: Vec, fpass: readonly [number, number], fs: number, opts: BandFilterOptions & { returnFilter: true }): BandFilterWithDesignResult
bandpass(x: Vec, fpass: readonly [number, number], opts: BandFilterOptions & { returnFilter: true }): BandFilterWithDesignResult
bandpass(x: Vec, fpass: readonly [number, number], fsOrOpts?: number | BandFilterOptions, opts?: BandFilterOptions): number[] | BandFilterWithDesignResult
```

**See Also:** [`bandstop`](bandstop.md) · [`designfilt`](../d-2/designfilt.md) · [`digitalFilter`](../d-2/digitalFilter.md) · [`filtord`](../f-1/filtord.md) · [`highpass`](../g-h/highpass.md) · [`lowpass`](../l/lowpass.md)
<!-- END GENERATED -->

Zero-phase bandpass filter from one call.

## Details

- `bandpass(x, fpass, fs?, opts?)` filters the signal with a steepness-controlled bandpass of the two edges `fpass = [f1, f2]` in Hz, matching MATLAB `bandpass`.
- Options: `impulseResponse`, `steepness`, `stopbandAttenuation` and `returnFilter` as for `lowpass`.

## Examples

### Basic Examples

```ts
bandpass([0, 1, 0, -1], [0.2, 0.6], 2).length; // => 4
```

## See Also

[`bandstop`](bandstop.md) removes the band instead, and [`lowpass`](../l/lowpass.md) and [`highpass`](../g-h/highpass.md) are the one-edge filters.
