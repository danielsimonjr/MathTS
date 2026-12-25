# randomPermutation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/wolfram-random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/wolfram-random.ts)

**Surfaces:** functions export

**Usage**

```ts
randomPermutation(n: number, options?: RandomPermutationOptions): RandomPermutationResult
randomPermutation(n: number, count: number, options?: RandomPermutationOptions): RandomPermutationResult[]
```

**See Also:** [`randomComplex`](randomComplex.md) · [`randomGeneratorState`](randomGeneratorState.md) · [`randomInstance`](randomInstance.md) · [`randomSeeding`](randomSeeding.md) · [`randomVariate`](randomVariate.md) · [`randomWord`](randomWord.md)
<!-- END GENERATED -->

A uniform random permutation of `1..n` in list and cycle form.

## Details

- `randomPermutation(n)` returns `{ list, cycles }`: the 1-based image list and the canonical disjoint cycles; `randomPermutation(n, count)` returns `count` of them, and `options.rng` or `options.seed` selects the stream.

## Examples

### Basic Examples

```ts
randomSeeding(7);
const p = randomPermutation(4);
p.list; // => [1, 3, 2, 4]
p.cycles; // => [[2, 3]]
```

## See Also

{randperm@random-generators} is the MATLAB form; {randomSeeding@random-generators} fixes the stream.
