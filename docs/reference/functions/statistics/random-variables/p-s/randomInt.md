# randomInt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-variables/random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-variables/random.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
randomInt(args_0: bigint): bigint
randomInt(args_0: bigint, args_1: bigint): bigint
randomInt(args_0: number): number
randomInt(args_0: number, args_1: number): number
randomInt(...args: unknown[]): unknown
```

**See Also:** [`pickRandom`](pickRandom.md) · [`random`](random.md) · [`seedProbabilityRng`](seedProbabilityRng.md)
<!-- END GENERATED -->

Uniform random integers from the shared seeded generator.

## Details

- Signatures: `randomInt()` is 0 or 1, `randomInt(max)` in [0, max), `randomInt(min, max)` in [min, max); `max` must be an integer at least 1 and `max > min`.
- Bigint intervals draw whole words of the native generator, and a size argument fills an array or matrix: `randomInt([2, 2], max)`.

## Examples

### Basic Examples

```ts
seedProbabilityRng(1);
[randomInt(), randomInt(10), randomInt(30, 40)]; // => [0, 4, 38]
randomInt([2, 2], 10); // => [[2, 5], [5, 7]]
```

## See Also

[`random`](random.md) draws real numbers, [`randperm`](../../random-generators/d-r/randperm.md) permutates instead of drawing, and [`seedProbabilityRng`](seedProbabilityRng.md) re-seeds.
