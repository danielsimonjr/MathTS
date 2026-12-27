# characterCounts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
characterCounts(str: string, n = 1): Record<string, number>
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`digitCount`](digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md) · [`integerExponent`](../i-l/integerExponent.md)
<!-- END GENERATED -->

Count characters or fixed-length substrings in a string.

## Details

- `characterCounts(str, n)` counts each `n`-character substring; the default `n = 1` counts characters.
- Keys are ordered by descending count, with ties kept in first-appearance order; an empty string gives an empty object.
- Iteration uses Unicode code points, not UTF-16 code units, so an astral character counts as one.
- `n` must be a positive integer.

## Examples

### Basic Examples

```ts
characterCounts('banana'); // => {"a":3,"n":2,"b":1}
characterCounts('banana', 2); // => {"an":2,"na":2,"ba":1}
```

### Scope

```ts
characterCounts(''); // => {}
characterCounts('abracadabra', 3); // => {"abr":2,"bra":2,"rac":1,"aca":1,"cad":1,"ada":1,"dab":1}
```

## See Also

[`digitCount`](digitCount.md) for digits of an integer, [`fromCharacterCode`](../f-h/fromCharacterCode.md) for code points, and [`toCharacterCode`](../r-t/toCharacterCode.md) for the inverse.
