# integerName

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
integerName(n: number | bigint, format: IntegerNameFormat = 'Words'): string
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Write an integer in English as a cardinal or ordinal name.

## Details

- `integerName(n)` returns the English words for `n`; `Words` and `Cardinal` are equivalent, and `Ordinal` gives forms such as `twenty-second`.
- Negative values are prefixed with `negative`; zero is `zero` or `zeroth`.
- It accepts safe-number integers and bigints with magnitude below `10^66`, covering names through vigintillion.

## Examples

### Basic Examples

```ts
integerName(42); // => "forty-two"
integerName(1001); // => "one thousand one"
```

### Scope

```ts
integerName(-17); // => "negative seventeen"
integerName(22, 'Ordinal'); // => "twenty-second"
```

### Properties and Relations

```ts
integerName(0, 'Ordinal'); // => "zeroth"
```

## See Also

[`romanNumeral`](../r-t/romanNumeral.md) for another written form and [`numberDecompose`](../m-o/numberDecompose.md) for splitting an integer into units.
