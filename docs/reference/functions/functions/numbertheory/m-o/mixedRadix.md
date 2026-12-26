# mixedRadix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
mixedRadix(bases: readonly number[]): MixedRadixBase
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Describe a mixed-radix numeral system for use with fromDigits and digit extraction.

## Details

- `mixedRadix(bases)` creates a frozen descriptor aligned from the right against the given radices.
- Digits beyond the leftmost radix occupy an unbounded leading digit, as in `[days, hours, minutes, seconds]` for `[24, 60, 60]`.
- Every base must be an integer at least 2 and the list must be non-empty.

## Examples

### Basic Examples

```ts
mixedRadix([24, 60, 60]).toDigits(100000); // => [1, 3, 46, 40]
fromDigits([1, 3, 46, 40], mixedRadix([24, 60, 60])); // => 100000
```

### Scope

```ts
mixedRadix([10, 10]).toDigits(1234); // => [12, 3, 4]
```

### Applications

Split a total number of inches into feet and leftover inches.

```ts
mixedRadix([12]).toDigits(77); // => [6, 5]
```

## See Also

[`fromDigits`](../f-h/fromDigits.md) for reconstructing a value and [`numberDecompose`](numberDecompose.md) for a related basis decomposition.
