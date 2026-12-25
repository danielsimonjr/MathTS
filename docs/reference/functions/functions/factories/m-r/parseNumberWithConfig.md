# parseNumberWithConfig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-02.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-02.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
parseNumberWithConfig(str: string): number | bigint | BigNumber | Fraction
```

**See Also:** [`divideScalar`](../d-h/divideScalar.md) · [`hasNumericValue`](../d-h/hasNumericValue.md) · [`isFinite`](../i-l/isFinite.md) · [`isZero`](../i-l/isZero.md)
<!-- END GENERATED -->

Parse a numeric literal string under the active configuration.

## Details

- `parseNumberWithConfig(text)` reads the text with the number type the configuration names: `'number'` (the default for this export) gives a JavaScript number, `'BigNumber'` a `BigNumber`, `'Fraction'` a `Fraction`, and `'bigint'` a `bigint` — with the decimal fallback to a plain number when the text carries a fraction or an exponent, because a `bigint` cannot represent those.
- A non-string argument throws, and a malformed token throws the parser's `SyntaxError` (`String "..." is not a valid number`), so a caller sees the same message an expression would raise.

## Examples

### Basic Examples

```ts
parseNumberWithConfig('3.5'); // => 3.5
parseNumberWithConfig('10'); // => 10
```

## See Also

[`number`](number.md) is the plain conversion, and selectedNumberOfText is the internal reader the expression parser shares.
