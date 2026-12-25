# typed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed-function/mathts-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed-function/mathts-typed.ts)

**Surfaces:** package root

**Usage**

```ts
typed(name: string, signatures: Record<string, SignatureImpl | ReferTo | ReferToSelf>): TypedFunction
typed(signatures: Record<string, SignatureImpl | ReferTo | ReferToSelf>): TypedFunction
typed(...args: Array<string | Record<string, SignatureImpl | ReferTo | ReferToSelf> | TypedFunction | (SignatureImpl & { signature: string; })>): TypedFunction
```

**See Also:** [`create`](create.md) · [`createMathTSTyped`](createMathTSTyped.md) · [`createTypedFunction`](createTypedFunction.md) · [`initTypedWasm`](initTypedWasm.md) · [`isTypedWasmAvailable`](isTypedWasmAvailable.md) · [`mathTyped`](mathTyped.md)
<!-- END GENERATED -->

The default typed-function instance of the vendored package.

## Details

- `typed` is the default export of `@danielsimonjr/mathts-typed-function` inside `@danielsimonjr/mathts-core`: the shared dispatch function of the vendored typed-function library, re-exported for callers that build functions without the MathTS numeric types.
- Calling `typed(name, signatures)` returns a typed function; the instance methods (`addType`, `addConversions`, `find`, `resolve`, `convert`, `referTo`, `referToSelf`, `createError` and the rest) carry typed-function's whole surface.
- The basic JavaScript types are registered, not the MathTS numeric types — `mathTyped` is the instance that dispatches on `Complex`, `BigNumber` and `Fraction`.
- `typed === mathTyped` is `false`; build a MathTS-configured copy with `createMathTSTyped`.

## Options

- None.

## Examples

### Basic Examples

```ts
const double = typed('double', { number: (x) => x * 2 });
double(21); // => 42
```

### Properties & Relations

```ts
typeof typed('sq', { number: (x) => x * x }); // => 'function'
create() !== typed; // => true
```

## See Also

[`mathTyped`](mathTyped.md) is the MathTS-configured shared instance, [`create`](create.md) builds an isolated plain instance, and [`createTypedFunction`](createTypedFunction.md) declares functions on `mathTyped`.
