# combinationsWithRep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/counts.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
combinationsWithRep(args_0: BigNumber, args_1: BigNumber): BigNumber
combinationsWithRep(args_0: BigNumber, args_1: number): BigNumber
combinationsWithRep(args_0: Fraction, args_1: bigint): Fraction
combinationsWithRep(args_0: bigint | Fraction, args_1: Fraction): Fraction
combinationsWithRep(args_0: bigint | Fraction, args_1: number): number
combinationsWithRep(args_0: bigint, args_1: bigint): bigint
combinationsWithRep(args_0: number, args_1: BigNumber): BigNumber
combinationsWithRep(args_0: number, args_1: bigint | Fraction): number
combinationsWithRep(args_0: number, args_1: number): number
combinationsWithRep(...args: unknown[]): number | bigint | BigNumber | Fraction
```

**See Also:** [`bernoulli`](bernoulli.md) · [`bernoulliNumbers`](bernoulliNumbers.md) · [`combinations`](combinations.md) · [`multinomial`](multinomial.md) · [`permutations`](permutations.md)
<!-- END GENERATED -->

Number of unordered choices with replacement: `C(n + k - 1, k)`.

## Details

- Exact arguments keep exact results, as for `combinations`: two bigints give the exact bigint and a Fraction the exact Fraction; a number beside one rounds to a number.

## Examples

### Basic Examples

```ts
combinationsWithRep(7, 5); // => 462
combinationsWithRep(5, 2); // => 15
```

### Applications

Choose two scoops from three flavors. Three pairs use different flavors and three more use the same flavor twice.

```ts
combinations(3, 2); // => 3
combinationsWithRep(3, 2); // => 6
```

## See Also

[`combinations`](combinations.md) excludes repetition; [`multinomial`](multinomial.md) is the split into groups.
