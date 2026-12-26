# createRobustTypeDef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
createRobustTypeDef(name: string, instanceProp: string, protoProp?: string): TypeDef
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md) · [`isArrayBuffer`](isArrayBuffer.md)
<!-- END GENERATED -->

Builds a `TypeDef` from the layered robust type test.

## Details

- Returns `{ name, test }`: `name` is the type name, `test` is [`createRobustTypeTest`](createRobustTypeTest.md) with the same three arguments.
- The `TypeDef` shape is what a dispatcher's `addType` consumes, so a custom type registers with one call.
- Without `protoProp` the prototype strategy falls back to `instanceProp`.

## Examples

### Basic Examples

```ts
const def = createRobustTypeDef('Matrix', 'isMatrix');
def.name; // => 'Matrix'
def.test({ isMatrix: true }); // => true
def.test({}); // => false
```

## See Also

[`createRobustTypeTest`](createRobustTypeTest.md) is the test it wraps, and [`createSymbolTypeDef`](createSymbolTypeDef.md) is the symbol-only variant.
