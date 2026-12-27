# isNumeric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
isNumeric(number)
isNumeric(BigNumber)
isNumeric(bigint)
isNumeric(Fraction)
isNumeric(boolean)
isNumeric(Complex)
isNumeric(Unit)
isNumeric(string)
isNumeric(null)
isNumeric(undefined)
isNumeric(Node)
isNumeric(Array)
isNumeric(Matrix)
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Whether a value holds a numeric datatype.

## Details

- `true` for a `number`, `BigNumber` or `Fraction`; a numeric **string** such as `'3'` is **not** numeric here (the string-aware test is [`hasNumericValue`](../d-h/hasNumericValue.md)), and a `Complex` is not either.
- The result of [`typeOf`](../s-t/typeOf.md) on an accepted value is exactly `'number'`, `'BigNumber'` or `'Fraction'`.

## Examples

### Basic Examples

```ts
isNumeric(3.5); // => true
isNumeric(bignumber(2)); // => true
isNumeric('3'); // => false
isNumeric(complex(1, 2)); // => false
```

## See Also

[`hasNumericValue`](../d-h/hasNumericValue.md) adds the numeric strings, and [`typeOf`](../s-t/typeOf.md) names the datatype this guard accepts.
