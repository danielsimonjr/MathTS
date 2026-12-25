# bandstop

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
bandstop(x: Vec, fstop: readonly [number, number], fs?: number, opts?: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }): number[]
bandstop(x: Vec, fstop: readonly [number, number], opts: Omit<BandFilterOptions, 'returnFilter'> & { returnFilter?: false }): number[]
bandstop(x: Vec, fstop: readonly [number, number], fs: number, opts: BandFilterOptions & { returnFilter: true }): BandFilterWithDesignResult
bandstop(x: Vec, fstop: readonly [number, number], opts: BandFilterOptions & { returnFilter: true }): BandFilterWithDesignResult
bandstop(x: Vec, fstop: readonly [number, number], fsOrOpts?: number | BandFilterOptions, opts?: BandFilterOptions): number[] | BandFilterWithDesignResult
```

**See Also:** [`bandpass`](bandpass.md) · [`designfilt`](../d-2/designfilt.md) · [`digitalFilter`](../d-2/digitalFilter.md) · [`filtord`](../f-1/filtord.md) · [`highpass`](../g-h/highpass.md) · [`lowpass`](../l/lowpass.md)
<!-- END GENERATED -->

Zero-phase bandstop filter from one call.

## Details

- `bandstop(x, fstop, fs?, opts?)` filters the signal with a steepness-controlled bandstop that removes the band of the two edges `fstop = [f1, f2]` in Hz, matching MATLAB `bandstop`.
- Options: `impulseResponse`, `steepness`, `stopbandAttenuation` and `returnFilter` as for `lowpass`.

## Examples

### Basic Examples

```ts
bandstop([0, 1, 0, -1], [0.3, 0.7], 2).length; // => 4
```

## See Also

[`bandpass`](bandpass.md) keeps the band instead.
