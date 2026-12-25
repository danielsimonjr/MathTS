# vmd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
vmd(x: unknown, opts?: VmdOptions): VmdResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md)
<!-- END GENERATED -->

Variational Mode Decomposition.

## Details

- `vmd(x, opts?)` decomposes the real signal into band-limited modes with the ADMM loop in the frequency domain of Dragomiretskiy and Zosso, on the mirror-extended signal of twice the length.
- The result is `{ imf, residual, centerFrequencies }`: the modes `[mode][sample]`, their reconstruction remainder, and the adapted center frequencies in normalized cycles per sample, from 0 to 0.5.
- Options: `numImf` (modes, default 5), `penaltyFactor` (`alpha`, default 1000), `lmUpdateRate` (`tau`, default 0), `relativeTolerance` (default `1e-6`) and `maxIterations` (default 500).

## Examples

### Basic Examples

```ts
const v = vmd([0, 1, 0, -1, 0, 1, 0, -1], { numImf: 2 });
v.imf.length; // => 2
```

## See Also

[`emd`](../e/emd.md) is the sifting decomposition, and [`hht`](../g-h/hht.md) reads the modes as a spectrum.
