# romanNumeral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
romanNumeral(n: number | bigint): string
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Convert an integer in the range -3999 to 3999 to a canonical Roman numeral.

## Details

- `romanNumeral(n)` uses standard subtractive notation, so 4 is `IV` and 1994 is `MCMXCIV`.
- Zero is `N` (nulla), and negative values carry a leading `-` sign.
- The input must be an integer in `[-3999, 3999]`; values outside that range throw `RangeError`.

## Examples

### Basic Examples

```ts
romanNumeral(1994); // => "MCMXCIV"
romanNumeral(2026); // => "MMXXVI"
```

### Scope

```ts
romanNumeral(0); // => "N"
romanNumeral(-42); // => "-XLII"
```

## See Also

[`fromRomanNumeral`](../f-h/fromRomanNumeral.md) for the inverse and [`integerName`](../i-l/integerName.md) for English number names.
