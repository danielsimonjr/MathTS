# mantissaExponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
mantissaExponent(x: number, base = 10): MantissaExponentResult
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Split a real number into a normalized mantissa and a power-of-base exponent.

## Details

- `mantissaExponent(x, base)` returns `{ mantissa, exponent }` with `x = mantissa · base^exponent` and `1/base <= |mantissa| < 1` for nonzero `x`.
- The base defaults to 10 and must be a finite number greater than 1; boundary rounding is corrected so exact powers of the base get the expected exponent.
- Zero gives `{ mantissa: 0, exponent: 0 }`; `NaN` and infinities give `NaN` for both fields.

## Examples

### Basic Examples

```ts
mantissaExponent(123.45); // => {"mantissa":0.12345,"exponent":3}
mantissaExponent(100); // => {"mantissa":0.1,"exponent":3}
```

### Scope

```ts
mantissaExponent(8, 2); // => {"mantissa":0.5,"exponent":4}
mantissaExponent(0); // => {"mantissa":0,"exponent":0}
```

## See Also

[`realDigits`](../r-t/realDigits.md) for the digits and exponent of a real value, and [`numberDigit`](numberDigit.md) for one digit at a time.
