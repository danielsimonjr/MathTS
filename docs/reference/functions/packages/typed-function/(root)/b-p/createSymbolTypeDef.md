# createSymbolTypeDef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
createSymbolTypeDef(name: string): TypeDef
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md) · [`isArrayBuffer`](isArrayBuffer.md)
<!-- END GENERATED -->

Builds a `TypeDef` from the symbol-only type test.

## Details

- Returns `{ name, test }`; `test` is [`createSymbolTypeTest`](createSymbolTypeTest.md) with the same `name`.
- Instances match only through the `Symbol.for('typed-function:type')` property: an object that identifies itself by a plain property does not satisfy this test.
- The `TypeDef` shape is what a dispatcher's `addType` consumes.

## Examples

### Basic Examples

```ts
const def = createSymbolTypeDef('DenseMatrix');
def.name; // => 'DenseMatrix'
def.test({ [TYPED_FUNCTION_TYPE]: 'DenseMatrix' }); // => true
def.test({ isDenseMatrix: true }); // => false
```

## See Also

[`createSymbolTypeTest`](createSymbolTypeTest.md) is the test it wraps, [`createRobustTypeDef`](createRobustTypeDef.md) adds the property fallbacks, and [`create`](../../../../core/typed-function/c-t/create.md) builds the dispatcher that consumes the definition.
