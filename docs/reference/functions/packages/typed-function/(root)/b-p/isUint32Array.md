# isUint32Array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isUint32Array(x: unknown) => x is Uint32Array
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is a `Uint32Array`.

## Details

- Returns the result of `x instanceof Uint32Array`.
- Other typed-array kinds return `false`, including `Int32Array`: the element type and signedness, not the view shape, decide.

## Examples

### Basic Examples

```ts
isUint32Array(new Uint32Array(1)); // => true
isUint32Array(new Int32Array(1)); // => false
isUint32Array(null); // => false
```

## See Also

[`isInt32Array`](isInt32Array.md) is the signed counterpart, and [`isTypedArray`](isTypedArray.md) accepts any typed-array view.
