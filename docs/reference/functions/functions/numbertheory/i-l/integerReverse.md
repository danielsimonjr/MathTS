# integerReverse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
integerReverse(n: number, base?: number): number
integerReverse(n: bigint, base?: number): bigint
integerReverse(n: number | bigint, base = 10): number | bigint
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Reverse the digits of an integer in a given base.

## Details

- `integerReverse(n, base)` reverses the base-`base` digits of `n`, preserving the sign and dropping leading zeros of the reversed result.
- The base defaults to 10; the numeric type of the input is preserved.
- A number result outside the safe-integer range throws `RangeError`; bigint results remain exact.

## Examples

### Basic Examples

```ts
integerReverse(1234); // => 4321
integerReverse(1200); // => 21
```

### Scope

```ts
integerReverse(-123); // => -321
integerReverse(10, 2); // => 5
```

### Properties and Relations

```ts
integerReverse(123456789012345678901n); // => 109876543210987654321n
```

## See Also

[`integerLength`](integerLength.md) for the digit count and [`digitCount`](../c-e/digitCount.md) for digit frequencies.
