# numberExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/digits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/digits.ts)

**Surfaces:** functions export

**Usage**

```ts
numberExpand(x: bigint, base?: number): bigint[]
numberExpand(x: number, base?: number): number[]
numberExpand(x: number | bigint, base = 10): number[] | bigint[]
```

**See Also:** [`baseDecode`](../a-b/baseDecode.md) · [`baseEncode`](../a-b/baseEncode.md) · [`byteArray`](../a-b/byteArray.md) · [`characterCounts`](../c-e/characterCounts.md) · [`digitCount`](../c-e/digitCount.md) · [`fromCharacterCode`](../f-h/fromCharacterCode.md) · [`fromDigits`](../f-h/fromDigits.md) · [`fromRomanNumeral`](../f-h/fromRomanNumeral.md)
<!-- END GENERATED -->

Expand a number into its positional place-value components.

## Details

- `numberExpand(x, base)` returns the nonzero positional terms whose sum is `x`; the base defaults to 10.
- Zero gives `[0]` (or `[0n]` for bigint input); negative values have negative terms.
- Fractional numbers are expanded through their fractional places, and bigint input returns bigint terms.

## Examples

### Basic Examples

```ts
numberExpand(1234); // => [1000, 200, 30, 4]
numberExpand(-123); // => [-100, -20, -3]
```

### Scope

```ts
numberExpand(12.34); // => [10, 2, 0.3, 0.04]
numberExpand(123n); // => [100n, 20n, 3n]
```

### Properties and Relations

```ts
numberExpand(10, 2); // => [8, 0, 2, 0]
numberExpand(0); // => [0]
```

## See Also

[`fromDigits`](../f-h/fromDigits.md) for the inverse direction and [`realDigits`](../r-t/realDigits.md) for the digit-exponent representation.
