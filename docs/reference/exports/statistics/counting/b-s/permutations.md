# permutations

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/counts.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutations(args_0: BigNumber): BigNumber
permutations(args_0: BigNumber, args_1: BigNumber): BigNumber
permutations(args_0: BigNumber, args_1: number): BigNumber
permutations(args_0: Fraction): number | Fraction
permutations(args_0: Fraction, args_1: bigint): Fraction
permutations(args_0: bigint): bigint
permutations(args_0: bigint | Fraction, args_1: Fraction): Fraction
permutations(args_0: bigint | Fraction, args_1: number): number
permutations(args_0: bigint, args_1: bigint): bigint
permutations(args_0: number): number
permutations(args_0: number, args_1: BigNumber): BigNumber
permutations(args_0: number, args_1: bigint | Fraction): number
permutations(args_0: number, args_1: number): number
permutations(...args: unknown[]): unknown
```

**See Also:** [`bernoulli`](bernoulli.md) · [`bernoulliNumbers`](bernoulliNumbers.md) · [`combinations`](combinations.md) · [`combinationsWithRep`](combinationsWithRep.md) · [`multinomial`](multinomial.md)
<!-- END GENERATED -->

Number of ordered subsets `P(n, k) = n! / (n-k)!`; one argument is `n!`.

## Details

- Exact arguments keep exact results: a bigint gives the exact bigint, an integer Fraction the exact Fraction, a BigNumber the value rounded once to the precision; a number beside an exact one gives a number.
- An Array or Matrix of `n` (or of `k`) gives the collection of the results.

## Examples

### Basic Examples

```ts
permutations(5); // => 120
permutations(5, 3); // => 60
```

## See Also

[`factorial`](factorial.md) is the one-argument form; [`combinations`](combinations.md) drops the order.
