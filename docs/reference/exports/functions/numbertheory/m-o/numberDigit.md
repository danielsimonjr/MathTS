# numberDigit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
numberDigit(x: number | bigint | Fraction, n: number, base = 10): number
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Extract one digit of a number at a given place in a base.

## Details

- `numberDigit(x, n, base)` returns the digit at place `base^n`: `n = 0` is the units digit, `n = -1` the first fractional digit.
- It works on `|x|` and accepts a `number`, `bigint`, or `Fraction`; the base defaults to 10.
- Non-finite `x` or `n` gives `NaN`; a finite non-integer `n` or base below 2 throws `RangeError`.

## Examples

### Basic Examples

```ts
numberDigit(1234.56, 2); // => 2
numberDigit(1234.56, -1); // => 5
```

### Scope

```ts
numberDigit(1234.56, -2); // => 6
numberDigit(-1234, 1); // => 3
```

### Properties and Relations

```ts
numberDigit(1234, 5); // => 0
```

## See Also

[`realDigits`](../r-t/realDigits.md) for the whole digit sequence, [`digitCount`](../c-e/digitCount.md) for frequencies, and [`integerLength`](../i-l/integerLength.md) for the number of integer digits.
