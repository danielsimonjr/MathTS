# isFiniteNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isFiniteNumber(x: unknown) => x is number
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is a finite number.

## Details

- `typeof x === 'number'` and `isFinite(x)` must both hold: `NaN`, `Infinity` and `-Infinity` return `false`, and every non-number (the string `'3'`, `null`, a `BigNumber`) returns `false`.
- Integers and decimals both qualify; the check distinguishes only against the non-finite number values.

## Examples

### Basic Examples

```ts
isFiniteNumber(3.2); // => true
isFiniteNumber(Infinity); // => false
isFiniteNumber(NaN); // => false
isFiniteNumber('3'); // => false
```

## See Also

[`isNonNegativeInteger`](isNonNegativeInteger.md) and [`isPositiveInteger`](isPositiveInteger.md) narrow a number further and [`createSafeConversion`](createSafeConversion.md) turns values into typed instances.
