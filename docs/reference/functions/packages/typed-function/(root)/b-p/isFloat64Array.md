# isFloat64Array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isFloat64Array(x: unknown) => x is Float64Array
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is a `Float64Array`.

## Details

- Returns the result of `x instanceof Float64Array`.
- Other typed-array kinds return `false`, including `Float32Array`: the element type, not the view shape, decides.

## Examples

### Basic Examples

```ts
isFloat64Array(new Float64Array(2)); // => true
isFloat64Array(new Float32Array(1)); // => false
isFloat64Array({}); // => false
```

## See Also

[`isTypedArray`](isTypedArray.md) accepts any typed-array view, and [`isFloat32Array`](isFloat32Array.md) is the 32-bit counterpart.
