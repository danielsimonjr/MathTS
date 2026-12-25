# fallingFactorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/factorial-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/factorial-sequences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fallingFactorial(args_0: Fraction, args_1: bigint | Fraction): Fraction
fallingFactorial(args_0: bigint, args_1: Fraction): Fraction
fallingFactorial(args_0: bigint, args_1: bigint): bigint
fallingFactorial(args_0: number, args_1: number): number
fallingFactorial(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`doubleFactorial`](doubleFactorial.md) · [`risingFactorial`](risingFactorial.md) · [`subfactorial`](subfactorial.md)
<!-- END GENERATED -->

Falling factorial `x * (x-1) * ... * (x-n+1)`.

## Details

- Zero terms give 1; a numeric `x` doubles the product, a bigint or an integer Fraction gives the exact value, and a NaN or infinite factor follows the sign rules of the product.
- `risingFactorial` is the counterpart with the factors `x, x+1, ...`.

## Examples

### Basic Examples

```ts
fallingFactorial(5, 3); // => 60
fallingFactorial(5, 5); // => 120
```

## See Also

[`risingFactorial`](risingFactorial.md) is the Pochhammer symbol; [`permutations`](permutations.md) is the integer case; [`factorial`](factorial.md) is `n` terms.
