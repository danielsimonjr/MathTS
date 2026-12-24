# byteArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
byteArray(input: readonly number[] | Uint8Array | string): Uint8Array
```

**See Also:** [`baseDecode`](baseDecode.md) · [`baseEncode`](baseEncode.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md) · [`integerExponent`](../i-l/integerExponent.md)
<!-- END GENERATED -->

Construct a validated Uint8Array from bytes, another byte array, or Base64 text.

## Details

- `byteArray(input)` returns a newly allocated `Uint8Array`; a `Uint8Array` input is copied.
- An array input must hold integers in `[0, 255]`; a string is decoded as standard Base64.
- A non-array, non-string input throws `TypeError`; an invalid byte or Base64 string throws `RangeError`.

## Examples

### Basic Examples

```ts
Array.from(byteArray([72, 105])); // => [72, 105]
Array.from(byteArray('SGk=')); // => [72, 105]
```

### Scope

```ts
Array.from(byteArray(new Uint8Array([1, 2, 3]))); // => [1, 2, 3]
```

## See Also

[`baseEncode`](baseEncode.md) and [`baseDecode`](baseDecode.md) for text encodings, and [`fromCharacterCode`](../f-h/fromCharacterCode.md) for text-to-byte conversions.
