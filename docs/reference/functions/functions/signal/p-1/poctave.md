# poctave

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/octave-bands.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/octave-bands.ts)

**Surfaces:** functions export

**Usage**

```ts
poctave(x: SignalOrSpectrum, opts?: PoctaveOptions): PoctaveResult
```

**See Also:** [`freqoctspace`](../f-3/freqoctspace.md)
<!-- END GENERATED -->

Power in octave bands.

## Details

- `poctave(x, opts?)` filters the signal with a Butterworth band filter for each band and takes the mean square of the output, or integrates a spectrum object `{ psd, frequencies }` band by band (MATLAB `poctave`).
- A band whose upper edge is above `fs / 2` is left out.
- Options include `fs`, `bandsPerOctave` per octave (default 1), `freqLimits` of the center frequencies and `filterOrder` of the band filters for a signal, with IEC 61672-1 `weighting`.

## Examples

### Basic Examples

```ts
poctave([0, 1, 0, -1], { fs: 64 }).power; // => [0.00013766890112274784, 0.0006962859088561201, 0.030573591489771845]
```

## See Also

[`freqoctspace`](../f-3/freqoctspace.md) lays out the bands.
