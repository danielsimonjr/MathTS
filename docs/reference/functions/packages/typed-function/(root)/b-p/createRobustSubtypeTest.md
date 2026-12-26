# createRobustSubtypeTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
createRobustSubtypeTest(typeName: string, instanceProp: string, parentProp: string): (x: unknown) => boolean
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md) · [`isArrayBuffer`](isArrayBuffer.md)
<!-- END GENERATED -->

Builds a type test that combines a subtype check with a parent-type fallback.

## Details

- The test layers the strategies of [`createRobustTypeTest`](createRobustTypeTest.md) over the subtype's own `instanceProp` (`isDenseMatrix`, say), then adds one fallback: when `x[instanceProp] === true`, the parent property `parentProp` (`isMatrix`) is checked with the same symbol/instance/prototype logic.
- The parent fallback never matches on the parent property alone; the instance property must also be `true`.
- Non-objects (primitives, `null`, `undefined`) fail every strategy and return `false`.

## Examples

### Basic Examples

```ts
const isDense = createRobustSubtypeTest('DenseMatrix', 'isDenseMatrix', 'isMatrix');
isDense({ isDenseMatrix: true, isMatrix: true }); // => true
isDense({ isDenseMatrix: true }); // => true
isDense({ isMatrix: true }); // => false
```

## See Also

[`createRobustTypeTest`](createRobustTypeTest.md) is the single-property layer it combines, and [`createSymbolTypeTest`](createSymbolTypeTest.md) holds only the symbol strategy.
