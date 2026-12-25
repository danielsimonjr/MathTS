# createSeededRng

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/rng.ts)

**Surfaces:** package root

**Usage**

```ts
createSeededRng(seed: number | string): SeededRng
```

**See Also:** [`boxMuller`](boxMuller.md) · [`createSeededRngFromState`](createSeededRngFromState.md) · [`mulberry32`](mulberry32.md)
<!-- END GENERATED -->

A forkable, serializable seeded random stream.

## Details

- `createSeededRng(seed)` returns a frozen `SeededRng` seeded with `seed`: a number seed is coerced with `seed | 0`, and a string seed is hashed with FNV-1a 32 over its UTF-8 bytes.
- The stream's methods: `next()` (uniform in `[0, 1)`), `nextInt(maxExclusive)` (integer in `[0, maxExclusive)`), `normal()` (N(0, 1) via the Box–Muller transform, with the second sample of each pair cached), `fork(label)` (an independent child stream), and `getState()` / `serialize()` / `restore(state)` for exact snapshots.
- `fork(label)` derives the child seed from the stream's seed and the label; it does not advance the parent stream or read its spare normal.
- A number seed and the plain `mulberry32` of the same value start their sequences identically.
- Not cryptographically secure.

## Options

- None.

## Examples

### Basic Examples

```ts
const rng = createSeededRng(42);
rng.next(); // => 0.6011037519201636

createSeededRng('a').seed; // => -468965076
```

### Forking

```ts
const rngFork = createSeededRng(42);
rngFork.fork('a').next(); // => 0.668102843221277
```

### Normal Samples

```ts
const z = createSeededRng(7);
z.normal(); // => 2.759372987028844
```

## See Also

[`createSeededRngFromState`](createSeededRngFromState.md) rebuilds a stream from `serialize`, [`mulberry32`](mulberry32.md) is the bare closure, and [`boxMuller`](boxMuller.md) is the normal transform.
