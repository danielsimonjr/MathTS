# integerExponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
integerExponent(n: number | bigint, base = 10): number
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Find the exponent of the highest power of a base that divides an integer.

## Details

- `integerExponent(n, base)` returns the `b`-adic valuation: the largest `e` with `base^e` dividing `n`.
- The base defaults to 10; negative `n` uses `|n|`; bigint input is supported.
- `integerExponent(0, base)` is `Infinity`; a base below 2 throws `RangeError`.

## Examples

### Basic Examples

```ts
integerExponent(12000); // => 3
integerExponent(24, 2); // => 3
```

### Scope

```ts
integerExponent(-54, 3); // => 3
integerExponent(0, 10); // => Infinity
```

### Properties and Relations

```ts
integerExponent(1n << 80n, 2); // => 80
```

## See Also

[`factorInteger`](../f-h/factorInteger.md) for the complete factorization and [`integerLength`](integerLength.md) for the number of digits.
