# randomGeneratorState

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/wolfram-random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/wolfram-random.ts)

**Surfaces:** functions export

**Usage**

```ts
randomGeneratorState(target?: Generator | RandStream): RandomGeneratorStateSnapshot
```

**See Also:** [`randomComplex`](randomComplex.md) · [`randomInstance`](randomInstance.md) · [`randomPermutation`](randomPermutation.md) · [`randomSeeding`](randomSeeding.md) · [`randomVariate`](randomVariate.md) · [`randomWord`](randomWord.md)
<!-- END GENERATED -->

Immutable snapshot of a generator's state (Wolfram `RandomGeneratorState`).

## Details

- `randomGeneratorState()` snapshots the default Wolfram generator, or pass a `Generator` or `RandStream` to read its state; the snapshot carries `method` (the bit generator name) and `state`.
- A snapshot passed to `randomSeeding` restores the exact state.

## Examples

### Basic Examples

```ts
typeof randomGeneratorState().method; // => 'string'
```

## See Also

[`randomSeeding`](randomSeeding.md) restores a snapshot; [`defaultRng`](defaultRng.md) builds the generators it reads.
