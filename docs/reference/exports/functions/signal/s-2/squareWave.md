# squareWave

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/windows-waveforms/waveforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/windows-waveforms/waveforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
squareWave(samples: Vec, duty?: number | undefined): number[]
squareWave(samples: VectorMatrix, duty?: number | undefined): OutputMatrix
```

**See Also:** [`chirp`](../c-1/chirp.md) · [`gaussPulse`](../g-h/gaussPulse.md) · [`sawtooth`](../s-1/sawtooth.md) · [`sweepPoly`](sweepPoly.md) · [`unitImpulse`](../u-v/unitImpulse.md)
<!-- END GENERATED -->

Square wave.

## Details

- `squareWave(t, duty?)` returns `+1` while the fraction of `t / 2π` is below `duty`, and `-1` after it; the phase wraps at `2π`.
- `duty` is the duty cycle in `[0, 1]` (default 0.5).

## Examples

### Basic Examples

```ts
squareWave([0, Math.PI, 2 * Math.PI, 3 * Math.PI]); // => [1, -1, 1, -1]
```

## See Also

[`sawtooth`](../s-1/sawtooth.md) is the ramp of the same phase convention, and [`sawtoothWave`](../s-1/sawtoothWave.md) uses the Wolfram unit-period convention.
