# mulberry32

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/rng.ts)

**Surfaces:** package root

**Usage**

```ts
mulberry32(seed: number): () => number
```

**See Also:** [`boxMuller`](boxMuller.md) · [`createSeededRng`](createSeededRng.md) · [`createSeededRngFromState`](createSeededRngFromState.md)
<!-- END GENERATED -->

A Mulberry32 uniform sample for a seed.

## Details

- `mulberry32(seed)` returns a stateless closure of the Mulberry32 generator seeded with `seed`; the seed is coerced with `seed | 0`.
- Each call yields the next uniform float in `[0, 1)`; the period is 2^32.
- Separate calls with the same seed do not share state, so two closures start from the same sequence.
- The generator is fast and reproducible, not cryptographically secure — use it for simulation and sampling, never for secrets.

## Options

- None.

## Examples

### Basic Examples

```ts
const rng = mulberry32(42);
rng(); // => 0.6011037519201636
rng(); // => 0.44829055899754167
```

### Properties & Relations

```ts
mulberry32(42)() === mulberry32(42)(); // => true
```

## See Also

[`createSeededRng`](createSeededRng.md) wraps the same generator in a forkable, serializable stream, and [`boxMuller`](boxMuller.md) turns its uniform samples into normal pairs.
