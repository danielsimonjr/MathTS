# fromDigits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
fromDigits(input: readonly bigint[], base?: number | bigint): bigint
fromDigits(input: readonly number[], base: bigint): bigint
fromDigits(input: readonly number[] | RealDigitsResult | string, base?: number | MixedRadixBase): number
fromDigits(input: readonly (number | bigint)[] | RealDigitsResult | string, base: number | bigint | MixedRadixBase = 10): number | bigint
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](fromCharacterCode.md) · [`fromRomanNumeral`](fromRomanNumeral.md) · [`integerExponent`](../i-l/integerExponent.md)
<!-- END GENERATED -->

Reconstruct a number from digits, a real-digits object, or a based string.

## Details

- `fromDigits(input, base)` evaluates digits in the given radix, which defaults to 10; carries outside `0..base-1` are folded naturally.
- It accepts a digit array, a `{ digits, exponent }` result from `realDigits`, or a string with optional sign and radix point.
- A bigint digit array or bigint base returns an exact bigint; a `MixedRadixBase` supports mixed-radix digits.
- An invalid string digit or base below 2 throws `RangeError`.

## Examples

### Basic Examples

```ts
fromDigits([1, 2, 3, 4]); // => 1234
fromDigits([1, 15], 10); // => 25
```

### Scope

```ts
fromDigits([1n, 0n, 1n], 2n); // => 5n
fromDigits('ff', 16); // => 255
```

### Properties and Relations

```ts
fromDigits('-101.1', 2); // => -5.5
```

## See Also

[`realDigits`](../r-t/realDigits.md) and [`integerDigits`](../../typed/i-1/integerDigits.md) for the inverse direction, and [`mixedRadix`](../m-o/mixedRadix.md) for a list of radices.
