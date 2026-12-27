# multinomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/counts.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
multinomial(args_0: bigint | BigNumber | Fraction): number | bigint | BigNumber | Fraction
multinomial(...args: unknown[]): number | bigint | BigNumber | Fraction
```

**See Also:** [`bernoulli`](bernoulli.md) · [`bernoulliNumbers`](bernoulliNumbers.md) · [`combinations`](combinations.md) · [`combinationsWithRep`](combinationsWithRep.md) · [`permutations`](permutations.md)
<!-- END GENERATED -->

Multinomial coefficient `n! / (a1! a2! ...)` of non-negative integer parts.

## Details

- The entries are varargs or a one-dimensional array (a matrix with more axes throws a DimensionError, as in mathjs).
- A BigNumber entry gives a BigNumber, a number entry a number; exact entries keep exact results, with a Fraction for Fraction entries and a bigint for bigint ones.

## Examples

### Basic Examples

```ts
multinomial([2, 1, 1]); // => 12
multinomial(2n, 2n); // => 6n
multinomial([3]); // => 1
```

## See Also

[`combinations`](combinations.md) is the two-part case; [`fallingFactorial`](fallingFactorial.md) is the product form of the numerator.
