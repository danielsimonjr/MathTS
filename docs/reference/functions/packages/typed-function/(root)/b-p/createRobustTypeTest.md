# createRobustTypeTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
createRobustTypeTest(typeName: string, instanceProp: string, protoProp?: string): (x: unknown) => boolean
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md) · [`isArrayBuffer`](isArrayBuffer.md)
<!-- END GENERATED -->

Builds a layered type test that survives minification and cross-realm boundaries.

## Details

- Strategy order per call, short-circuiting on the first match:
  1. the `Symbol.for('typed-function:type')` property equals `typeName`;
  2. `x[instanceProp] === true`;
  3. `x.constructor.prototype[protoProp] === true`, with `protoProp` defaulting to `instanceProp`.
- The symbol strategy is the most resilient: a symbol property survives minification, bundler compilation and realm boundaries; the instance property survives minification; the prototype check is the legacy fallback.
- Constructor access in strategy 3 is wrapped in a try/catch, so an exotic object without a working `constructor` returns `false` instead of throwing.
- Non-objects (`null`, `undefined`, primitives) return `false` from every strategy.

## Examples

### Basic Examples

```ts
const isMatrix = createRobustTypeTest('Matrix', 'isMatrix');
isMatrix({ [TYPED_FUNCTION_TYPE]: 'Matrix' }); // => true
isMatrix({ isMatrix: true }); // => true
isMatrix(Object.create({ isMatrix: true })); // => true
isMatrix({}); // => false
isMatrix('Matrix'); // => false
```

## See Also

[`createRobustTypeDef`](createRobustTypeDef.md) wraps the test as a `TypeDef`, [`createRobustSubtypeTest`](createRobustSubtypeTest.md) adds a parent-type fallback, and [`createSymbolTypeTest`](createSymbolTypeTest.md) holds only the symbol strategy.
