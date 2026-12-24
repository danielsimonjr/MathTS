# numberDecompose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
numberDecompose(x: number, basis: readonly number[]): number[]
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Decompose a number greedily into coefficients along a basis of units.

## Details

- `numberDecompose(x, basis)` returns `[c1, ..., ck]` with `Σ ci · basis[i] = x` for a positive finite basis.
- All coefficients except the last are truncated toward zero; the last holds the exact remainder in units of the final basis element.
- Negative values are handled symmetrically, and `numberCompose` reconstructs `x` from the result.

## Examples

### Basic Examples

```ts
numberDecompose(3661, [3600, 60, 1]); // => [1, 1, 1]
numberDecompose(10.75, [5, 1, 0.25]); // => [2, 0, 3]
```

### Scope

```ts
numberDecompose(-3661, [3600, 60, 1]); // => [-1, -1, -1]
```

## See Also

[`numberCompose`](numberCompose.md) for the inverse and [`mixedRadix`](mixedRadix.md) for positional decompositions.
