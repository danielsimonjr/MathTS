# isTypedArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isTypedArray(x: unknown) => x is ArrayBufferView
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is a typed-array view.

## Details

- `ArrayBuffer.isView(x)` and `!(x instanceof DataView)` must both hold, so every typed-array kind (`Float64Array`, `Uint32Array`, …) passes and a `DataView` fails.
- A `Buffer` in Node is a typed-array view and passes.
- A raw `ArrayBuffer` is not a view: [`isArrayBuffer`](isArrayBuffer.md) tests it.

## Examples

### Basic Examples

```ts
isTypedArray(new Float64Array(4)); // => true
isTypedArray(new DataView(new ArrayBuffer(8))); // => false
isTypedArray(new ArrayBuffer(8)); // => false
isTypedArray([]); // => false
```

## See Also

[`isFloat64Array`](isFloat64Array.md), [`isFloat32Array`](isFloat32Array.md), [`isInt32Array`](isInt32Array.md) and [`isUint32Array`](isUint32Array.md) narrow the kind, and [`isArrayBuffer`](isArrayBuffer.md) tests the backing buffer.
