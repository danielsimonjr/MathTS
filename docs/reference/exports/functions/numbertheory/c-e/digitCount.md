# digitCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
digitCount(n: number | bigint, base?: number): number[]
digitCount(n: number | bigint, base: number, digit: number | readonly number[]): number
digitCount(n: number | bigint, base = 10, digit?: number | readonly number[]): number[] | number
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](characterCounts.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md) · [`integerExponent`](../i-l/integerExponent.md)
<!-- END GENERATED -->

Count the digits of an integer in a base, or count occurrences of a digit pattern.

## Details

- `digitCount(n, base)` returns counts ordered `[count(1), ..., count(base-1), count(0)]`, with zero last as in Wolfram `DigitCount`.
- A single `digit` returns the count of that digit; a digit array counts non-overlapping occurrences of the pattern.
- `n = 0` gives an all-zero array; a negative `n` counts the digits of `|n|`; bigint input is supported.
- `base` must be at least 2 and a digit must lie in `0..base-1`.

## Examples

### Basic Examples

```ts
digitCount(102030); // => [1, 1, 1, 0, 0, 0, 0, 0, 0, 3]
digitCount(255, 2, 1); // => 8
```

### Scope

```ts
digitCount(121212, 10, [1, 2]); // => 3
digitCount(0); // => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
```

### Properties and Relations

```ts
digitCount(-112233, 10, 2); // => 2
digitCount(1111, 10, [1, 1]); // => 2
```

## See Also

[`integerLength`](../i-l/integerLength.md) for the total number of digits, [`digitSum`](digitSum.md) for the digit sum, and [`characterCounts`](characterCounts.md) for text counts.
