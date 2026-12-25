# isNonNegativeInteger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isNonNegativeInteger(x: unknown) => x is number
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is an integer of at least zero.

## Details

- Requires `Number.isInteger(x)` and `x >= 0`: `0` and `7` pass, `-1` and `1.5` fail.
- Every non-number fails, including the string `'0'`.

## Examples

### Basic Examples

```ts
isNonNegativeInteger(0); // => true
isNonNegativeInteger(7); // => true
isNonNegativeInteger(-1); // => false
isNonNegativeInteger(1.5); // => false
isNonNegativeInteger('0'); // => false
```

## See Also

[`isPositiveInteger`](isPositiveInteger.md) excludes zero, and [`isFiniteNumber`](isFiniteNumber.md) is the wider number check.
