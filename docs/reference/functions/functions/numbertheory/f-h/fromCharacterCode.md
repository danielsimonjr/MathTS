# fromCharacterCode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
fromCharacterCode(codes: number | readonly number[], encoding: CharacterEncoding = 'Unicode'): string
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromDigits`](fromDigits.md) · [`fromRomanNumeral`](fromRomanNumeral.md) · [`integerExponent`](../i-l/integerExponent.md)
<!-- END GENERATED -->

Build a string from Unicode code points or encoded bytes.

## Details

- `fromCharacterCode(codes, encoding)` accepts one integer or an array of integers; the default encoding is `Unicode`.
- `Unicode` accepts code points up to `0x10FFFF`, including astral characters; `UTF-8` interprets the values as bytes; `ASCII` accepts bytes up to 127.
- An invalid code point or byte throws `RangeError`; a non-number element throws `TypeError`.

## Examples

### Basic Examples

```ts
fromCharacterCode([65, 66, 67]); // => "ABC"
fromCharacterCode(960); // => "π"
```

### Scope

```ts
fromCharacterCode([207, 128], 'UTF-8'); // => "π"
fromCharacterCode([72, 105, 33], 'ASCII'); // => "Hi!"
```

## See Also

[`toCharacterCode`](../r-t/toCharacterCode.md) for the inverse and [`baseEncode`](../a-b/baseEncode.md) for another byte-to-text conversion.
