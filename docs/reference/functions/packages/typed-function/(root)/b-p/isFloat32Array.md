# isFloat32Array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isFloat32Array(x: unknown) => x is Float32Array
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is a `Float32Array`.

## Details

- Returns the result of `x instanceof Float32Array`.
- Other typed-array kinds return `false`, including `Float64Array`: the element type, not the view shape, decides.

## Examples

### Basic Examples

```ts
isFloat32Array(new Float32Array(1)); // => true
isFloat32Array(new Float64Array(1)); // => false
isFloat32Array(null); // => false
```

## See Also

[`isTypedArray`](isTypedArray.md) accepts any typed-array view, and [`isFloat64Array`](isFloat64Array.md) is the 64-bit counterpart.
