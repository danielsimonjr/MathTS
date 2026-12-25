# gaussn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussn(n: number, opts?: NoiseGeneratorOptions): number[]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md) · [`standardize`](../s-2/standardize.md)
<!-- END GENERATED -->

Vector of Gaussian white noise.

## Details

- `gaussn(n, opts?)` generates `n` samples of Gaussian white noise with the Box-Muller transform, zero mean and unit standard deviation by default (PTC Mathcad `gaussn`).
- Options: `mean`, `std` (which must not be negative) and `seed` for a deterministic result.

## Examples

### Basic Examples

```ts
gaussn(4, { seed: 42 }).length; // => 4
```

## See Also

[`onefn`](../n-o/onefn.md) colors the noise to `1 / f^slope`.
