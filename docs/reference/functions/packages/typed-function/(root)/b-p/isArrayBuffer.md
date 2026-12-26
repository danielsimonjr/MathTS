# isArrayBuffer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isArrayBuffer(x: unknown) => x is ArrayBuffer
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is an `ArrayBuffer`.

## Details

- Returns the result of `x instanceof ArrayBuffer`.
- The typed-array views and a `DataView` are not buffers: [`isTypedArray`](isTypedArray.md) tests them.
- A `SharedArrayBuffer` is a distinct constructor, so it returns `false`.

## Examples

### Basic Examples

```ts
isArrayBuffer(new ArrayBuffer(8)); // => true
isArrayBuffer(new Float64Array(2)); // => false
isArrayBuffer(new SharedArrayBuffer(8)); // => false
isArrayBuffer({}); // => false
```

## See Also

[`isTypedArray`](isTypedArray.md) tests the typed-array views, and [`createSafeConversion`](createSafeConversion.md) builds conversions between value types.
