# boxMuller

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/rng.ts)

**Surfaces:** package root

**Usage**

```ts
boxMuller(u1: number, u2: number): [number, number]
```

**See Also:** [`createSeededRng`](createSeededRng.md) · [`createSeededRngFromState`](createSeededRngFromState.md) · [`mulberry32`](mulberry32.md)
<!-- END GENERATED -->

A Box–Muller normal pair from two uniforms.

## Details

- `boxMuller(u1, u2)` transforms two uniforms in `[0, 1)` into two independent standard normal samples.
- The first uniform is clamped away from 0 internally, so `u1 === 0` does not call `log(0)`; the result is finite, not NaN.
- The transform is the classical Box–Muller: `sqrt(-2 ln u1) * cos(2π u2)` and its sine twin, independent N(0, 1) samples when the inputs are uniform.
- The `normal()` method of a seeded stream (`createSeededRng`) consumes this transform over its own uniform draws and caches the second sample of each pair.

## Options

- None.

## Examples

### Basic Examples

```ts
boxMuller(0.5, 0.5)[0]; // => -1.1774100225154747
boxMuller(0.5, 0.5)[1]; // => 1.4419114153575892e-16
```

### The Zero Clamp

```ts
Number.isFinite(boxMuller(0, 0.5)[0]); // => true
```

## See Also

[`createSeededRng`](createSeededRng.md) holds the pair cache on a stream, and [`mulberry32`](mulberry32.md) supplies the underlying uniform samples.
