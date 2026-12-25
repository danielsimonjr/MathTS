# factorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/factorial.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/factorial.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
factorial(args_0: bigint): bigint
factorial(...args: unknown[]): unknown
```

<!-- END GENERATED -->

Factorial `n!` of a number, with exact results for bigint and Fraction arguments.

## Details

- A number gives the double of `n!` (gamma(n + 1), so a fractional argument works); a bigint gives the exact bigint, an integer Fraction the exact Fraction and a non-integer Fraction the gamma value.
- An Array or Matrix argument maps over the entries.

## Examples

### Basic Examples

```ts
factorial(5); // => 120
factorial(30n); // => 265252859812191058636308480000000n
```

## See Also

[`permutations`](permutations.md) is `n!` with an optional cut, [`doubleFactorial`](doubleFactorial.md) skips every second factor, and [`subfactorial`](subfactorial.md) counts derangements.
