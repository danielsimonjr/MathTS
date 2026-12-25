# risingFactorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/factorial-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/factorial-sequences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
risingFactorial(args_0: Fraction, args_1: bigint | Fraction): Fraction
risingFactorial(args_0: bigint, args_1: Fraction): Fraction
risingFactorial(args_0: bigint, args_1: bigint): bigint
risingFactorial(args_0: number, args_1: number): number
risingFactorial(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`doubleFactorial`](doubleFactorial.md) · [`fallingFactorial`](fallingFactorial.md) · [`subfactorial`](subfactorial.md)
<!-- END GENERATED -->

Rising factorial (Pochhammer symbol) `x * (x+1) * ... * (x+n-1)`.

## Details

- Zero terms give 1; exact arguments (bigint, integer Fraction) keep exact results, and a number doubles the product.

## Examples

### Basic Examples

```ts
risingFactorial(3, 4); // => 360
risingFactorial(1, 5); // => 120
```

## See Also

[`fallingFactorial`](fallingFactorial.md) is the mirror; [`doubleFactorial`](doubleFactorial.md) steps by two.
