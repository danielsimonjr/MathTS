# randperm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-generators/matlab-rng.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-generators/matlab-rng.ts)

**Surfaces:** functions export

**Usage**

```ts
randperm(nOrStream: number | RandStream | Generator, kOrN?: number, maybeK?: number): number[]
```

**See Also:** [`rand`](rand.md) · [`randi`](randi.md) · [`randn`](randn.md) · [`rng`](rng.md)
<!-- END GENERATED -->

Random permutation of `1..n`, or `k` unique integers from `1..n`.

## Details

- `randperm(n)` shuffles `1..n`, `randperm(n, k)` gives `k` unique values without replacement (`k <= n`), and `randperm(stream, n, k?)` takes an explicit `RandStream` or `Generator`.
- The global stream is the one `rng` seeds.

## Examples

### Basic Examples

```ts
rng('default');
randperm(5); // => [1, 2, 4, 3, 5]
randperm(10, 3).length; // => 3
```

## See Also

[`rng`](rng.md) seeds the stream; [`randomPermutation`](randomPermutation.md) adds the cycle form; [`datasample`](../../matlab-procedures/a-t/datasample.md) samples weighted data.
