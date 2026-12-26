# @danielsimonjr/mathts-typed-function

Utility helpers around [typed-function](https://github.com/josdejong/typed-function) for MathTS.

## Vendored dispatcher

This package vendors the ESM runtime of `@danielsimonjr/typed-function@5.0.0-alpha.4` (MIT, integrity `sha512-8frL4OQGbB2v9NnKf4Uc92GBQZ9p9F8HbkfJlceiTEkpgJU7DWCC1x4evdxRdsW/tKyJkEqNQX9z3dueUEea1g==`) under `vendor/` and bundles it with zero external runtime dependencies. `@danielsimonjr/mathts-core` depends on `@danielsimonjr/mathts-typed-function` directly for polymorphic dispatch.

In addition to `typed` and `create`, this package exports MathTS-specific helpers (signature parsing, safe conversions, robust type tests, and shared guards).

## Core integration

The internal entry point owns the MathTS dispatch table, numeric conversions, type registry,
prototype bridge and collection callback markers. Core passes its constructors and type guards
to `createTypedIntegration` once. Import `mathTyped` from `@danielsimonjr/mathts-core` for that
configured dispatcher, or use this package's `create` for an independent instance.

## Install

```sh
npm install @danielsimonjr/mathts-typed-function
```

For application code, prefer `mathTyped` from `@danielsimonjr/mathts-core` unless you need the helpers below directly.

## Example

```ts node
import { buildSignature, parseSignature } from '@danielsimonjr/mathts-typed-function';

const signature = buildSignature('number', 'string');
console.log(signature); // number, string
console.log(parseSignature(signature)); // ['number', 'string']
```

## Exports

| Category            | Names                                                                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fork re-exports     | `typed`, `create`, type `TypedFunction`                                                                                                                                    |
| Symbol / signatures | `TYPED_FUNCTION_TYPE`, `parseSignature`, `buildSignature`                                                                                                                  |
| Type tests          | `isNumber`, `isInteger`, `isTypedArray`, `isFloat64Array`, `isFloat32Array`, …                                                                                             |
| Def builders        | `createSymbolTypeTest`, `createRobustTypeTest`, `createRobustSubtypeTest`, `createSafeConversion`, `createSafeConversionDef`, `createSymbolTypeDef`, `createRobustTypeDef` |
| Errors              | `NoMatchingSignatureError`, `TypeConversionError`                                                                                                                          |

## License

MIT (c) Daniel Simon Jr.
