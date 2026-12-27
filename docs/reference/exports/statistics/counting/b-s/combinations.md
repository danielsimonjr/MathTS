# combinations

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/counts.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
combinations(args_0: BigNumber, args_1: BigNumber): BigNumber
combinations(args_0: BigNumber, args_1: number): BigNumber
combinations(args_0: Fraction, args_1: bigint): Fraction
combinations(args_0: bigint | Fraction, args_1: Fraction): Fraction
combinations(args_0: bigint | Fraction, args_1: number): number
combinations(args_0: bigint, args_1: bigint): bigint
combinations(args_0: number, args_1: BigNumber): BigNumber
combinations(args_0: number, args_1: bigint | Fraction): number
combinations(args_0: number, args_1: number): number
combinations(...args: unknown[]): unknown
```

**See Also:** [`bernoulli`](bernoulli.md) · [`bernoulliNumbers`](bernoulliNumbers.md) · [`combinationsWithRep`](combinationsWithRep.md) · [`multinomial`](multinomial.md) · [`permutations`](permutations.md)
<!-- END GENERATED -->

Binomial coefficient `C(n, k)` of unordered choices without replacement.

## Details

- Two bigints give the exact bigint, a Fraction the exact Fraction, and a BigNumber the exact value rounded once to the precision; with a number argument the result is a number.
- The options object `{ exact?: boolean, repetition?: boolean }` enables the gamma generalization (`exact: false`, so `combinations(5.5, 2, { exact: false })` works) and combinations with repetition.
- An Array or Matrix of `n` (or of `k`) gives the collection of the results.

## Examples

### Basic Examples

```ts
combinations(5, 2); // => 10
combinations(10, 0); // => 1
combinations(5.5, 2, { exact: false }); // => 12.375
combinations(57n, 28n); // => 15033633249770520n
```

## See Also

[`permutations`](permutations.md) orders the choices; [`combinationsWithRep`](combinationsWithRep.md) repeats them; [`multinomial`](multinomial.md) splits n into more than two parts.
