# freqoctspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/octave-bands.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/octave-bands.ts)

**Surfaces:** functions export

**Usage**

```ts
freqoctspace(fmin: number, fmax: number, n = 1, opts?: FreqoctspaceOptions): OctaveBands
```

**See Also:** [`poctave`](../p-1/poctave.md)
<!-- END GENERATED -->

Fractional-octave bands in a range.

## Details

- `freqoctspace(fmin, fmax, n?, opts?)` returns the octave bands whose centers lie between `fmin` and `fmax` (MATLAB `freqoctspace`).
- `n` is the number of bands per octave (default 1); `octaveRatioBase` is 10 (default) or 2, and `referenceFrequency` shifts the band grid.

## Examples

### Basic Examples

```ts
freqoctspace(500, 2000).centers; // => [501.18723362727235, 1000, 1995.2623149688795]
```

## See Also

[`poctave`](../p-1/poctave.md) integrates a spectrum over these bands.
