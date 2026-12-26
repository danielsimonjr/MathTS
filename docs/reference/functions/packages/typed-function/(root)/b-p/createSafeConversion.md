# createSafeConversion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
createSafeConversion<T>(TargetClass: new (...args: never[]) => T, transform?: (value: unknown) => unknown[]): (value: unknown) => T
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md) · [`isArrayBuffer`](isArrayBuffer.md)
<!-- END GENERATED -->

Wraps a class constructor as a conversion that always calls `new`.

## Details

- An ES6 class called without `new` throws in compiled and strict-mode code; this wrapper constructs the instance through `new` in every mode.
- Without `transform`, the incoming value is the sole constructor argument.
- With `transform`, the wrapper passes `transform(value)` to the constructor as an argument array: `createSafeConversion(Complex, (x) => [x, 0])` converts a number `x` into `new Complex(x, 0)`.
- The converted value keeps its target type, so a dispatcher conversion registered with this convert never loses the class identity of its result.

## Examples

### Basic Examples

```ts
const toComplex = createSafeConversion(Complex, (x) => [x, 0]);
const c = toComplex(4);
c.re; // => 4
c.im; // => 0
```

## See Also

[`createSafeConversionDef`](createSafeConversionDef.md) bundles the conversion with its `from` and [`to`](../../../../functions/typed/t-1/to.md) type names.
