# bernoulli

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/counts.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bernoulli(args_0: number): number
bernoulli(...args: unknown[]): unknown
```

**See Also:** [`bernoulliNumbers`](bernoulliNumbers.md) · [`combinations`](combinations.md) · [`combinationsWithRep`](combinationsWithRep.md) · [`multinomial`](multinomial.md) · [`permutations`](permutations.md)
<!-- END GENERATED -->

n-th Bernoulli number, exact as a Fraction or rounded for a number.

## Details

- `B_0 = 1`, `B_1 = -1/2`, and every odd `B_n` with `n > 1` is 0; an even `n` uses the cotangent-coefficient recursion.
- A bigint or Fraction index gives the exact rational (`B_2` is the Fraction 1/6, not the double 0.1666...); a BigNumber index rounds the exact value once to the precision.
- For an even `n` above 258 the value is above the largest double: `-Infinity` when `n / 2` is even, `Infinity` when it is odd.

## Examples

### Basic Examples

```ts
bernoulli(0); // => 1
bernoulli(1); // => -0.5
bernoulli(2); // => 0.16666666666666666
bernoulli(4); // => -0.033333333333333326
bernoulli(7); // => 0
```

## See Also

[`bernoulliNumbers`](bernoulliNumbers.md) (the array form) is not public; [`doubleFactorial`](doubleFactorial.md) is the neighboring sequence.
