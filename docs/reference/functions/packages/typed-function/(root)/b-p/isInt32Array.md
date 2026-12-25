# isInt32Array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isInt32Array(x: unknown) => x is Int32Array
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is an `Int32Array`.

## Details

- Returns the result of `x instanceof Int32Array`.
- Other typed-array kinds return `false`, including `Uint32Array`: the element type and signedness, not the view shape, decide.

## Examples

### Basic Examples

```ts
isInt32Array(new Int32Array(1)); // => true
isInt32Array(new Uint32Array(1)); // => false
isInt32Array(new Float64Array(1)); // => false
```

## See Also

[`isUint32Array`](isUint32Array.md) is the unsigned counterpart, and [`isTypedArray`](isTypedArray.md) accepts any typed-array view.
