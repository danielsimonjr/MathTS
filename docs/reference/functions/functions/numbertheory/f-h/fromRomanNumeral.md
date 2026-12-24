# fromRomanNumeral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
fromRomanNumeral(str: string): number
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](fromCharacterCode.md) · [`fromDigits`](fromDigits.md) · [`integerExponent`](../i-l/integerExponent.md)
<!-- END GENERATED -->

Parse a canonical Roman numeral into an integer.

## Details

- `fromRomanNumeral(str)` is case-insensitive and accepts `N` for 0 and an optional leading `-` for a negative value.
- It accepts only canonical subtractive notation, so non-standard forms such as `IIII` or `VX` throw `RangeError`.
- The result lies in `[-3999, 3999]`; an empty or malformed string throws.

## Examples

### Basic Examples

```ts
fromRomanNumeral('MCMXCIV'); // => 1994
fromRomanNumeral('xlii'); // => 42
```

### Scope

```ts
fromRomanNumeral('N'); // => 0
fromRomanNumeral('-IX'); // => -9
```

## See Also

[`romanNumeral`](../r-t/romanNumeral.md) for the inverse and [`fromDigits`](fromDigits.md) for positional numeral systems.
