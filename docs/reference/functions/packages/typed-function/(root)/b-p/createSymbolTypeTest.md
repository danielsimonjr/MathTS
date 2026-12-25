# createSymbolTypeTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
createSymbolTypeTest(typeName: string): (x: unknown) => boolean
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`isArrayBuffer`](isArrayBuffer.md)
<!-- END GENERATED -->

Builds a type test that checks the `Symbol.for('typed-function:type')` property.

## Details

- The test is `true` when `x` is a non-null object whose symbol-named property equals `typeName`; a class opts in by setting `[TYPED_FUNCTION_TYPE] = 'DenseMatrix'` on its instances.
- A symbol property survives minification, bundler compilation and crossing module or realm boundaries, which makes this the most resilient of the type tests.
- The check reads `typeof x === 'object'`, so a value that carries the symbol but fails the object check (a callable, a primitive) returns `false`.
- [`TYPED_FUNCTION_TYPE`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function) is the constant that names the symbol.

## Examples

### Basic Examples

```ts
const isDense = createSymbolTypeTest('DenseMatrix');
isDense({ [TYPED_FUNCTION_TYPE]: 'DenseMatrix' }); // => true
isDense({ isDenseMatrix: true }); // => false
isDense(null); // => false
```

## See Also

[`createSymbolTypeDef`](createSymbolTypeDef.md) wraps the test as a `TypeDef`, and [`createRobustTypeTest`](createRobustTypeTest.md) layers the instance-property and prototype fallbacks on top of this strategy.
