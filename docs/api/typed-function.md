# @danielsimonjr/mathts-typed-function API Reference

Runtime dispatch, signatures and conversions for MathTS.

The package bundles the dispatcher and has no runtime dependencies. Core supplies its numeric constructors to the internal integration factory and exposes the configured `mathTyped` dispatcher.

- **Package:** `@danielsimonjr/mathts-typed-function` 0.3.1
- **Directory:** `typed-function/`
- **Dependencies:** None
- **Entry points:** `.`, `./internal` (workspace integration), `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-typed-function
```

## Exports

35 exported names, read from the built entry of this package.

### class (2)

`NoMatchingSignatureError`, `TypeConversionError`

### function (32)

`buildSignature`, `create`, `createRobustSubtypeTest`, `createRobustTypeDef`, `createRobustTypeTest`, `createSafeConversion`, `createSafeConversionDef`, `createSymbolTypeDef`, `createSymbolTypeTest`, `isArray`, `isArrayBuffer`, `isBigInt`, `isBoolean`, `isFiniteNumber`, `isFloat32Array`, `isFloat64Array`, `isFunction`, `isInt32Array`, `isInteger`, `isNaN`, `isNonNegativeInteger`, `isNull`, `isNullOrUndefined`, `isNumber`, `isObject`, `isPositiveInteger`, `isString`, `isTypedArray`, `isUint32Array`, `isUndefined`, `parseSignature`, `typed`

### symbol (1)

`TYPED_FUNCTION_TYPE`

## See also

- [typed-function/README.md](../../typed-function/README.md) — package README
- [API index](./README.md)
