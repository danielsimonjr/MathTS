# @danielsimonjr/mathts-typed-function API Reference

Utility helpers for typed-function integration in MathTS.

typed-function has no MathTS workspace dependency. It wraps the typed-function fork and adds the signature, conversion and type-test helpers that core uses for runtime dispatch.

- **Package:** `@danielsimonjr/mathts-typed-function` 0.3.0
- **Directory:** `packages/typed-function/`
- **Dependencies:** `typed-function`
- **Entry points:** `.`, `./package.json`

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

- [packages/typed-function/README.md](../../packages/typed-function/README.md) — package README
- [API index](./README.md)
