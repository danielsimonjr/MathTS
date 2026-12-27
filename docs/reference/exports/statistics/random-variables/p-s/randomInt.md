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

- `randomInt()` gives 0 or 1. A single positive integer `max` sets the range `[0, max)`. With two integer arguments, the range is `[min, max)` with `min < max`.
- Bigint intervals draw whole words of the native generator, and a size argument fills an array or matrix: `randomInt([2, 2], max)`.

## Examples

### Basic Examples

```ts
seedProbabilityRng(1);
[randomInt(), randomInt(10), randomInt(30, 40)]; // => [0, 4, 38]
randomInt([2, 2], 10); // => [[2, 5], [5, 7]]
```

### Scope

Both bounds can be negative. Here only −3 is eligible because the upper endpoint is excluded.

```ts
randomInt(-3, -2); // => -3
```

## See Also

[`random`](random.md) draws real numbers, [`randperm`](../../random-generators/d-r/randperm.md) shuffles a range without replacement, and [`seedProbabilityRng`](seedProbabilityRng.md) re-seeds.
