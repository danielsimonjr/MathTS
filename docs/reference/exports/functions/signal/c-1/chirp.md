# chirp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/windows-waveforms/waveforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/windows-waveforms/waveforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
chirp(samples: Vec, f0: number, t1: number, f1: number, opts?: ChirpOptions | undefined): number[]
chirp(samples: VectorMatrix, f0: number, t1: number, f1: number, opts?: ChirpOptions | undefined): OutputMatrix
```

**See Also:** [`gaussPulse`](../g-h/gaussPulse.md) · [`sawtooth`](../s-1/sawtooth.md) · [`squareWave`](../s-2/squareWave.md) · [`sweepPoly`](../s-2/sweepPoly.md) · [`unitImpulse`](../u-v/unitImpulse.md)
<!-- END GENERATED -->

Cosine chirp with a swept frequency.

## Details

- `chirp(t, f0, t1, f1, opts?)` builds `cos(2π φ(t) + φ0)`, where the instantaneous frequency runs from `f0` at `t = 0` to `f1` at `t = t1`, in Hz.
- `method` is `'linear'` (default), `'quadratic'`, `'logarithmic'` or `'hyperbolic'` ('lin', 'quad', 'log', 'hyp' as shorthands); the logarithmic sweep needs nonzero `f0` and `f1` of the same sign, the hyperbolic one needs nonzero `f0` and `f1`.
- `phi` is the phase offset (default 0), in radians or, with `phiUnits: 'deg'`, in degrees.
- The quadratic sweep places its vertex at `t = 0` (`vertexZero: true`, default) or at `t = t1`, or with the MATLAB `shape: 'convex' | 'concave'`.
- `t1` must be finite and above 0.

## Examples

### Basic Examples

```ts
chirp([0, 0.5, 1], 1, 1, 3); // => [1, 0, 1]
```

## See Also

[`sweepPoly`](../s-2/sweepPoly.md) sweeps with a polynomial instantaneous frequency, and [`gaussPulse`](../g-h/gaussPulse.md) sweeps within one pulse.
