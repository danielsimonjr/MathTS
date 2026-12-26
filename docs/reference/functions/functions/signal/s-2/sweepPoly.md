# sweepPoly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/windows-waveforms/waveforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/windows-waveforms/waveforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sweepPoly(samples: Vec, polyCoeffs: Vec | VectorMatrix, phi?: number | undefined): number[]
sweepPoly(samples: VectorMatrix, polyCoeffs: Vec | VectorMatrix, phi?: number | undefined): OutputMatrix
```

**See Also:** [`chirp`](../c-1/chirp.md) · [`gaussPulse`](../g-h/gaussPulse.md) · [`sawtooth`](../s-1/sawtooth.md) · [`squareWave`](squareWave.md) · [`unitImpulse`](../u-v/unitImpulse.md)
<!-- END GENERATED -->

Cosine with a polynomial instantaneous frequency.

## Details

- `sweepPoly(t, polyCoeffs, phi?)` builds `cos(2π φ(t) + φ0)`, where φ(t) integrates the polynomial with the coefficients `polyCoeffs`, highest order first (numpy poly1d order); `phi` is the initial phase in radians (SciPy's phase takes degrees — this one does not).
- A coefficient list of two or more entries makes a chirp.

## Examples

### Basic Examples

```ts
sweepPoly([0, 1], [1, 0]); // => [1, -1]
```

## See Also

[`chirp`](../c-1/chirp.md) sweeps with a named law instead of a polynomial.
