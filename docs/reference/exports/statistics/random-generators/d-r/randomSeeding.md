# randomSeeding

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/wolfram-random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/wolfram-random.ts)

**Surfaces:** functions export

**Usage**

```ts
randomSeeding(seed: SeedInput | 'automatic' | RandomGeneratorStateSnapshot): RandomGeneratorStateSnapshot
randomSeeding<T>(seed: SeedInput | 'automatic' | RandomGeneratorStateSnapshot, fn: (rng: Generator) => T): T
```

**See Also:** [`randomComplex`](randomComplex.md) · [`randomGeneratorState`](randomGeneratorState.md) · [`randomInstance`](randomInstance.md) · [`randomPermutation`](randomPermutation.md) · [`randomVariate`](randomVariate.md) · [`randomWord`](randomWord.md)
<!-- END GENERATED -->

Reseeds the Wolfram stream, or runs a callback under an isolated seed.

## Details

- Without a callback, `randomSeeding(seed)` reseeds the default Wolfram generator and returns the previous state snapshot; with one, `randomSeeding(seed, fn)` runs `fn(rng)` under the temporary seed and restores the state, even when `fn` throws.
- `seed` takes an integer, a string, `'automatic'` (fresh OS entropy) or a `RandomGeneratorStateSnapshot`.

## Examples

### Basic Examples

```ts
randomSeeding(42);
const a = Array.from(randomVariate(normalDist(5, 2), 4));
randomSeeding(42);
Array.from(randomVariate(normalDist(5, 2), 4)); // => [3.672535370036153, 4.641408593852239, 9.296584430610839, 5.331979848195126]
```

## See Also

[`randomGeneratorState`](randomGeneratorState.md) captures the state; [`randomVariate`](randomVariate.md) consumes the stream.
