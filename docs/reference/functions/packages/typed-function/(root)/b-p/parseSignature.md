# parseSignature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
parseSignature(signature: string): string[]
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Parses a signature string into its type names.

## Details

- The string splits on commas, each part is trimmed, and empty parts are dropped: `' Complex ,Matrix '` yields `['Complex', 'Matrix']`.
- An empty or all-whitespace string yields `[]`.
- The order of the names is kept; the names pass through unvalidated.
- [`buildSignature`](buildSignature.md) is the inverse.

## Examples

### Basic Examples

```ts
parseSignature('number, number'); // => ['number', 'number']
parseSignature(' Complex ,Matrix '); // => ['Complex', 'Matrix']
parseSignature(''); // => []
parseSignature('number,, Matrix,'); // => ['number', 'Matrix']
```

## See Also

[`buildSignature`](buildSignature.md) is the inverse, and [`typed`](../../../../core/typed-function/c-t/typed.md) consumes signature maps to build dispatching functions.
