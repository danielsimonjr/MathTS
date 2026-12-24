# integerLength

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
integerLength(n: number | bigint, base = 10): number
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Count the digits of an integer in a chosen base.

## Details

- `integerLength(n, base)` returns the number of digits of `|n|`; the base defaults to 10.
- `integerLength(0, base)` is 0 for every supported base, and a negative `n` uses its absolute value.
- The base must be an integer at least 2; bigint input is supported.

## Examples

### Basic Examples

```ts
integerLength(12345); // => 5
integerLength(0); // => 0
```

### Scope

```ts
integerLength(-99); // => 2
integerLength(8, 2); // => 4
```

## See Also

[`digitCount`](../c-e/digitCount.md) for per-digit counts and [`integerExponent`](integerExponent.md) for trailing zero powers of the base.
