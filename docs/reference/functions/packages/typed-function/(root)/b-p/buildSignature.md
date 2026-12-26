# buildSignature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
buildSignature(...types: string[]): string
```

**See Also:** [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md) · [`isArrayBuffer`](isArrayBuffer.md)
<!-- END GENERATED -->

Joins type names into a typed-function signature string.

## Details

- The names join with `, ` in the order given: `buildSignature('number', 'Matrix')` returns `'number, Matrix'`.
- With no arguments the result is the empty string, the signature shape of a no-argument function.
- The names pass through unvalidated: the function joins whatever strings it receives and invents nothing.
- [`parseSignature`](parseSignature.md) is the inverse and splits a signature string back into names.

## Examples

### Basic Examples

```ts
buildSignature('number', 'Complex', 'Matrix'); // => 'number, Complex, Matrix'
buildSignature(); // => ''
```

## See Also

[`parseSignature`](parseSignature.md) splits a signature back into names, and [`typed`](../../../../core/typed-function/c-t/typed.md) consumes a signature map to build a function.
