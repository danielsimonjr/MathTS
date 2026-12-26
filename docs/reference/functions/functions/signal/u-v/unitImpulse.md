# unitImpulse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/windows-waveforms/waveforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/windows-waveforms/waveforms.ts)

**Surfaces:** functions export

**Usage**

```ts
unitImpulse(n: number, idx?: number | 'mid'): number[]
```

**See Also:** [`chirp`](../c-1/chirp.md) · [`gaussPulse`](../g-h/gaussPulse.md) · [`sawtooth`](../s-1/sawtooth.md) · [`squareWave`](../s-2/squareWave.md) · [`sweepPoly`](../s-2/sweepPoly.md)
<!-- END GENERATED -->

Discrete unit impulse.

## Details

- `unitImpulse(n, idx?)` returns a vector of `n` zeros with a single 1 at the index `idx` (default 0; `'mid'` is `floor(n / 2)`).
- The index must fall in `[0, n)`, and `n` must be a non-negative integer.

## Examples

### Basic Examples

```ts
unitImpulse(4); // => [1, 0, 0, 0]
```

### Scope

```ts
unitImpulse(4, 'mid'); // => [0, 0, 1, 0]
```

## See Also

[`lcorr`](../l/lcorr.md) of a signal with [`unitImpulse`](unitImpulse.md) returns the signal itself.
