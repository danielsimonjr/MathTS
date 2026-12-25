# integerDigits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/digits.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
integerDigits(args_0: number): number[]
integerDigits(args_0: bigint): bigint[]
integerDigits(args_0: number, args_1: number): number[]
integerDigits(args_0: Fraction): Fraction[]
integerDigits(args_0: bigint, args_1: bigint): bigint[]
integerDigits(args_0: Fraction, args_1: bigint | Fraction): Fraction[]
integerDigits(args_0: bigint, args_1: Fraction): Fraction[]
integerDigits(...args: unknown[]): number[] | bigint[] | Fraction[]
```

<!-- END GENERATED -->

Decimal digits of an integer as an array, most significant first.

## Details

- `n` — Integer input.

## Examples

### Basic Examples

```ts
integerDigits(1234); // => [1, 2, 3, 4]
```

## See Also

[[`str2num`](../s-2/str2num.md)](../s-2/str2num.md) and [[`num2str`](../n-2/num2str.md)](../n-2/num2str.md) handle string forms.
