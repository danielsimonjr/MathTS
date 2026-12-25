# doubleFactorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/factorial-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/factorial-sequences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
doubleFactorial(args_0: Fraction): Fraction
doubleFactorial(args_0: bigint): bigint
doubleFactorial(args_0: number): number
doubleFactorial(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`fallingFactorial`](fallingFactorial.md) · [`risingFactorial`](risingFactorial.md) · [`subfactorial`](subfactorial.md)
<!-- END GENERATED -->

Double factorial `n!!` = `n (n-2) (n-4) ...`.

## Details

- A number gives the correctly rounded double of the exact integer and is `Infinity` from `301!!` on; a bigint or an integer Fraction gives the exact value.
- `(-1)!! = 0!! = 1` by convention.

## Examples

### Basic Examples

```ts
doubleFactorial(5); // => 15
doubleFactorial(6); // => 48
```

## See Also

[`factorial`](factorial.md) steps by one; [`risingFactorial`](risingFactorial.md) is the Pochhammer form.
