# numberCompose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
numberCompose(coeffs: readonly number[], basis: readonly number[]): number
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Reconstruct a number from coefficients and a basis of units.

## Details

- `numberCompose(coeffs, basis)` returns `Σ coeffs[i] · basis[i]`.
- It is the inverse of `numberDecompose`: the arrays must be non-empty and have equal length.
- Non-number elements throw `TypeError`; mismatched or empty arrays throw `RangeError`.

## Examples

### Basic Examples

```ts
numberCompose([1, 1, 1], [3600, 60, 1]); // => 3661
numberCompose([2, 0, 3], [5, 1, 0.25]); // => 10.75
```

### Scope

```ts
numberCompose([1, 1], [60, 1]); // => 61
```

## See Also

[`numberDecompose`](numberDecompose.md) for the inverse and [`mixedRadix`](mixedRadix.md) for positional mixed-radix units.
