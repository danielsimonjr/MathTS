# baseEncode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
baseEncode(data: Uint8Array | readonly number[] | string, encoding: BaseEncoding = 'Base64'): string
```

**See Also:** [`baseDecode`](baseDecode.md) · [`byteArray`](byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md) · [`integerExponent`](../i-l/integerExponent.md)
<!-- END GENERATED -->

Encode bytes or a UTF-8 string as Base64, Base32, hex, or Base85 text.

## Details

- `baseEncode(data, encoding)` accepts a `Uint8Array`, an array of byte integers, or a string, which is encoded as UTF-8.
- The encodings are `Base64` (default), `Base64URL`, `Base32`, `Base16` (alias `Hex`), and `Base85`; the result is ASCII text.
- Array elements must be integers in `0..255`; an invalid type throws `TypeError` and an out-of-range byte throws `RangeError`.

## Examples

### Basic Examples

```ts
baseEncode('Hello'); // => "SGVsbG8="
baseEncode([255, 0, 170], 'Base16'); // => "FF00AA"
```

### Scope

```ts
baseEncode('foobar', 'Base32'); // => "MZXW6YTBOI======"
baseEncode([0xfb, 0xff, 0xfe], 'Base64URL'); // => "-__-"
```

## See Also

[`baseDecode`](baseDecode.md) for the inverse and [`byteArray`](byteArray.md) for constructing the binary input.
