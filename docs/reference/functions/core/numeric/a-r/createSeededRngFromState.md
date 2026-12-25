# createSeededRngFromState

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/rng.ts)

**Surfaces:** package root

**Usage**

```ts
createSeededRngFromState(state: SeededRngState): SeededRng
```

**See Also:** [`boxMuller`](boxMuller.md) · [`createSeededRng`](createSeededRng.md) · [`mulberry32`](mulberry32.md)
<!-- END GENERATED -->

Rebuild a seeded stream from a state snapshot.

## Details

- `createSeededRngFromState(state)` returns a frozen `SeededRng` whose evolving state word and Box–Muller spare come from `state`, a snapshot produced by `getState()` or `serialize()` on another stream.
- The rebuilt stream continues the exact bit-identical sequence of the original stream at the moment of the snapshot — uniforms, integers, normals and `fork` children included.
- The snapshot's `seed` is fixed: `restore` on the rebuilt stream still refuses a snapshot of a different seed.
- The state fields are validated strictly — a non-plain object, a wrong version, a non-int32 field or a non-finite spare throws, before a stream exists.

## Options

- None.

## Examples

### Basic Examples

```ts
const a = createSeededRng(42);
a.next();
const reborn = createSeededRngFromState(a.serialize());
a.next() === reborn.next(); // => true
```

## See Also

[`createSeededRng`](createSeededRng.md) creates the streams the snapshots come from, and its `restore` restores a state in place.
