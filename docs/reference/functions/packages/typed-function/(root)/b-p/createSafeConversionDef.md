# createSafeConversionDef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
createSafeConversionDef<T>(from: string, to: string, TargetClass: new (...args: never[]) => T, transform?: (value: unknown) => unknown[]): ConversionDef
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md) · [`isArrayBuffer`](isArrayBuffer.md)
<!-- END GENERATED -->

Builds a `ConversionDef` around a constructor-backed safe conversion.

## Details

- Returns `{ from, to, convert }`; `convert` is [`createSafeConversion`](createSafeConversion.md) applied to the same `TargetClass` and `transform`.
- The shape is ready for a dispatcher's conversion registry: `from` and `to` name the source and target types, `convert` performs the construction.
- A `transform` turns one incoming value into the constructor argument array (for example `[x, 0]`); without one the value passes alone.

## Examples

### Basic Examples

```ts
const conv = createSafeConversionDef('number', 'Complex', Complex, (x) => [x, 0]);
conv.from; // => 'number'
conv.to; // => 'Complex'
conv.convert(2).re; // => 2
```

## See Also

[`createSafeConversion`](createSafeConversion.md) builds the bare convert function, and [`typed`](../../../../core/typed-function/c-t/typed.md) is the dispatcher that consumes a `ConversionDef`.
