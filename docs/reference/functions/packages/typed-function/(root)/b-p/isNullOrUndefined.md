# isNullOrUndefined

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
isNullOrUndefined(x: unknown) => x is null | undefined
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Test whether a value is `null` or `undefined`.

## Details

- `x === null` or `x === undefined`, and nothing else: `0`, `''` and `false` return `false`.
- Use it to catch an absent value before a member access.

## Examples

### Basic Examples

```ts
isNullOrUndefined(null); // => true
isNullOrUndefined(undefined); // => true
isNullOrUndefined(0); // => false
isNullOrUndefined(''); // => false
```

## See Also

[`isFiniteNumber`](isFiniteNumber.md) and [`isPositiveInteger`](isPositiveInteger.md) narrow a value's type before the member access.
