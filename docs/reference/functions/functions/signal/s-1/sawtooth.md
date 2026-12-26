# sawtooth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/windows-waveforms/waveforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/windows-waveforms/waveforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sawtooth(samples: Vec, width?: number | undefined): number[]
sawtooth(samples: VectorMatrix, width?: number | undefined): OutputMatrix
```

**See Also:** [`chirp`](../c-1/chirp.md) · [`gaussPulse`](../g-h/gaussPulse.md) · [`squareWave`](../s-2/squareWave.md) · [`sweepPoly`](../s-2/sweepPoly.md) · [`unitImpulse`](../u-v/unitImpulse.md)
<!-- END GENERATED -->

Sawtooth wave of SciPy.

## Details

- `sawtooth(t, width?)` rises from `-1` at phase 0 to `+1` at phase `2π · width`, then falls back to `-1` at `2π`.
- `width` in `[0, 1]` (default 1) is the fraction of the period spent rising: 1 is a rising ramp and 0.5 a triangle.

## Examples

### Basic Examples

```ts
sawtooth([0, Math.PI / 2, Math.PI, 2 * Math.PI]); // => [-1, -0.5, 0, -1]
```

## See Also

[`sawtoothWave`](sawtoothWave.md) is the Wolfram unit-period form, and [`squareWave`](../s-2/squareWave.md) is the two-level wave.
