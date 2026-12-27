# randomWord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/wolfram-random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/wolfram-random.ts)

**Surfaces:** functions export

**Usage**

```ts
randomWord(options?: RandomWordOptions): string
randomWord(count: number, options?: RandomWordOptions): string[]
```

**See Also:** [`randomComplex`](randomComplex.md) · [`randomGeneratorState`](randomGeneratorState.md) · [`randomInstance`](randomInstance.md) · [`randomPermutation`](randomPermutation.md) · [`randomSeeding`](randomSeeding.md) · [`randomVariate`](randomVariate.md)
<!-- END GENERATED -->

Random words from a built-in lexicon or a custom dictionary.

## Details

- `randomWord()` is one word of the built-in lexicon, `randomWord(count)` an array of `count`, and `randomWord(options)` or `randomWord(count, options)` takes `{ dictionary }` for a caller-supplied word list.
- Without a `rng` or `seed` option the active Wolfram stream is used, so `randomSeeding` fixes the result.

## Examples

### Basic Examples

```ts
typeof randomWord(); // => 'string'
randomWord(3).length; // => 3
```

## See Also

[`randomSeeding`](randomSeeding.md) fixes the stream; [`pickRandom`](../../random-variables/p-s/pickRandom.md) draws from a caller's array.
