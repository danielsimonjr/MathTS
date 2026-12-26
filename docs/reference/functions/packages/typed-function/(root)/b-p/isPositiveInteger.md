# isPositiveInteger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isPositiveInteger(x: unknown) => x is number
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is an integer greater than zero.

## Details

- Requires `Number.isInteger(x)` and `x > 0`: `3` passes, `0`, `-1` and `2.5` fail.
- Every non-number fails.

## Examples

### Basic Examples

```ts
isPositiveInteger(3); // => true
isPositiveInteger(0); // => false
isPositiveInteger(2.5); // => false
```

## See Also

[`isNonNegativeInteger`](isNonNegativeInteger.md) accepts zero, and [`isFiniteNumber`](isFiniteNumber.md) is the wider number check.
