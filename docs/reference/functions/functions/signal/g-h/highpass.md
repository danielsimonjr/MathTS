# highpass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
highpass(x: Vec, fpass: number, fs?: number, opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }): number[]
highpass(x: Vec, fpass: number, opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }): number[]
highpass(x: Vec, fpass: number, fs: number, opts: BandFilterOptions & { returnFilter: true }): BandFilterWithDesignResult
highpass(x: Vec, fpass: number, opts: BandFilterOptions & { returnFilter: true }): BandFilterWithDesignResult
highpass(x: Vec, fpass: number, fsOrOpts?: number | BandFilterOptions, opts?: BandFilterOptions): number[] | BandFilterWithDesignResult
```

**See Also:** [`bandpass`](../b-1/bandpass.md) · [`bandstop`](../b-1/bandstop.md) · [`designfilt`](../d-2/designfilt.md) · [`digitalFilter`](../d-2/digitalFilter.md) · [`filtord`](../f-1/filtord.md) · [`lowpass`](../l/lowpass.md)
<!-- END GENERATED -->

Zero-phase highpass filter from one call.

## Details

- `highpass(x, fpass, fs?, opts?)` filters the signal with a steepness-controlled highpass and undoes the phase, matching MATLAB `highpass`.
- `fpass` is the passband edge in Hz, between 0 and `fs / 2`.
- Options: `impulseResponse`, `steepness`, `stopbandAttenuation` and `returnFilter` as for `lowpass`.

## Examples

### Basic Examples

```ts
highpass([0, 1, 0, -1], 0.6, 2).length; // => 4
```

## See Also

[`lowpass`](../l/lowpass.md) is the complementary filter, and [`bandpass`](../b-1/bandpass.md) and [`bandstop`](../b-1/bandstop.md) are the band forms.
