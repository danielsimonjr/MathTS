# subfactorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/factorial-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/factorial-sequences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
subfactorial(args_0: Fraction): Fraction
subfactorial(args_0: bigint): bigint
subfactorial(args_0: number): number
subfactorial(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`doubleFactorial`](doubleFactorial.md) · [`fallingFactorial`](fallingFactorial.md) · [`risingFactorial`](risingFactorial.md)
<!-- END GENERATED -->

Subfactorial `!n`, the number of derangements of n items.

## Details

- A number gives the correctly rounded double of the exact integer and is `Infinity` from `!171` on; a bigint or an integer Fraction gives the exact value.
- The bigint recursion is `!n = (n - 1) (!(n - 1) + !(n - 2))`.

## Examples

### Basic Examples

```ts
subfactorial(4); // => 9
subfactorial(5); // => 44
```

## See Also

[`permutations`](permutations.md) counts every order; [`bernoulli`](bernoulli.md) gives the next sequence of exact rationals.
