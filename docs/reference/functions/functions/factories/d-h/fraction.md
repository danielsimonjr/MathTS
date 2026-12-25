# fraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
fraction(n: number | bigint | string | boolean | CoreBigNumber | CoreFraction, d?: number | bigint): CoreFraction
fraction(value: readonly unknown[]): unknown[]
fraction(value: BridgeMatrix): BridgeMatrix
fraction(value: unknown): CoreFraction | unknown[] | BridgeMatrix
```

**See Also:** [`bigint`](../a-c/bigint.md) · [`bignumber`](../a-c/bignumber.md) · [`boolean`](../a-c/boolean.md) · [`complex`](../a-c/complex.md) · [`matrix`](../m-r/matrix.md) · [`number`](../m-r/number.md) · [`sparse`](../s-t/sparse.md) · [`string`](../s-t/string.md)
<!-- END GENERATED -->

Rational number from two integers, a decimal or their text.

## Details

- `fraction(n, d?)` builds `n/d` from two numbers (or bigints) exactly; without a denominator the value is the fraction that represents the input, so `fraction(0.6)` is the finite fraction nearest `0.6`, which prints as `0.6`.
- A string parses as the fraction its text names (`'0.6'`, `'1/3'`), an existing `Fraction` passes through unchanged, and a `BigNumber` converts through its exact decimal text.
- A non-finite number throws (`Infinity cannot be represented as a fraction`); `null` gives the zero fraction, and an array or matrix converts element by element.
- An object of the fraction.js shape (`n`, `d`, optional `s`) builds from the parts it names.

## Examples

### Basic Examples

```ts
fraction(4, 2).toString(); // => "2"
fraction(0.6).toString(); // => "0.6"
fraction('0.6').toString(); // => "0.6"
```

## See Also

[`bigint`](../a-c/bigint.md), [`bignumber`](../a-c/bignumber.md) and [`number`](../m-r/number.md) are the numeric conversions of this folder.
