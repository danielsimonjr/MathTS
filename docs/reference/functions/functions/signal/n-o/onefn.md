# onefn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
onefn(n: number, slope: number = 1, opts?: NoiseGeneratorOptions): number[]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md) · [`standardize`](../s-2/standardize.md)
<!-- END GENERATED -->

Colored noise of a power-law spectrum.

## Details

- `onefn(n, slope?, opts?)` generates `n` samples of `1 / f^slope` noise: pink noise for `slope = 1`, brown for `slope = 2` and white (Gaussian noise itself) for `slope = 0` (PTC Mathcad `onefn`).
- It shapes Gaussian white noise in the frequency domain with amplitude `1 / k^(slope / 2)`, zeroes the DC component and normalizes to zero mean and unit variance.
- Options: `seed` for a deterministic result.

## Examples

### Basic Examples

```ts
onefn(8, 1, { seed: 42 }).length; // => 8
```

## See Also

[`gaussn`](../g-h/gaussn.md) is the white noise `slope = 0` starts from.
