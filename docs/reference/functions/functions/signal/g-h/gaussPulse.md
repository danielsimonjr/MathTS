# gaussPulse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/windows-waveforms/waveforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/windows-waveforms/waveforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gaussPulse(samples: Vec, fc: number, bw?: number | undefined, bwr?: number | undefined): number[]
gaussPulse(samples: VectorMatrix, fc: number, bw?: number | undefined, bwr?: number | undefined): OutputMatrix
```

**See Also:** [`chirp`](../c-1/chirp.md) · [`sawtooth`](../s-1/sawtooth.md) · [`squareWave`](../s-2/squareWave.md) · [`sweepPoly`](../s-2/sweepPoly.md) · [`unitImpulse`](../u-v/unitImpulse.md)
<!-- END GENERATED -->

Gaussian-modulated cosine pulse.

## Details

- `gaussPulse(t, fc, bw?, bwr?)` multiplies the cosine of `2π fc t` with the envelope `exp(-a t²)`, whose `exp(-a t²)` falls to `10^(bwr / 20)` at the fractional bandwidth `bw`.
- `fc` is the center frequency in Hz; `bw` defaults to 0.5 and the reference level `bwr` to -6 dB.
- The envelope is the same as that of `gauspuls` here.

## Examples

### Basic Examples

```ts
gaussPulse([0, 0.001], 1000); // => [1, 0.40943290494207846]
```

## See Also

[`gauspuls`](gauspuls.md) adds the cutoff mode and the quadrature component.
