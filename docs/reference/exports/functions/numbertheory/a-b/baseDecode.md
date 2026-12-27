# baseDecode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
baseDecode(str: string, encoding: BaseEncoding = 'Base64'): Uint8Array
```

**See Also:** [`baseEncode`](baseEncode.md) · [`byteArray`](byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md) · [`integerExponent`](../i-l/integerExponent.md)
<!-- END GENERATED -->

Decode a base-encoded string into a Uint8Array.

## Details

- `baseDecode(str, encoding)` inverts `baseEncode`; the default encoding is `Base64`.
- It supports `Base64`, `Base64URL`, `Base32`, `Base16` (alias `Hex`), and `Base85`.
- Invalid characters, length, or padding throws `RangeError`; an unknown encoding or non-string input throws `TypeError`.

## Examples

### Basic Examples

```ts
Array.from(baseDecode('SGVsbG8=')); // => [72, 101, 108, 108, 111]
Array.from(baseDecode('FF00AA', 'Base16')); // => [255, 0, 170]
```

### Scope

```ts
Array.from(baseDecode('Zm9vYmFy')); // => [102, 111, 111, 98, 97, 114]
Array.from(baseDecode('ff00ab', 'Hex')); // => [255, 0, 171]
```

## See Also

[`baseEncode`](baseEncode.md) for the inverse, [`byteArray`](byteArray.md) for a Base64 byte constructor, and [`toCharacterCode`](../r-t/toCharacterCode.md) for text encodings.
