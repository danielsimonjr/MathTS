# toCharacterCode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
toCharacterCode(str: string, encoding: CharacterEncoding = 'Unicode'): number[]
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Convert a string into Unicode code points or encoded bytes.

## Details

- `toCharacterCode(str, encoding)` returns an array of codes; the default `Unicode` yields full code points and handles surrogate pairs.
- `UTF-8` returns the byte sequence and `ASCII` returns 7-bit codes.
- A non-ASCII character with the `ASCII` encoding throws `RangeError`.

## Examples

### Basic Examples

```ts
toCharacterCode('ABC'); // => [65, 66, 67]
toCharacterCode('π', 'UTF-8'); // => [207, 128]
```

### Scope

```ts
toCharacterCode('Hi!', 'ASCII'); // => [72, 105, 33]
toCharacterCode('A😀'); // => [65, 128512]
```

## See Also

[`fromCharacterCode`](../f-h/fromCharacterCode.md) for the inverse and [`baseEncode`](../a-b/baseEncode.md) for encoding bytes as text.
