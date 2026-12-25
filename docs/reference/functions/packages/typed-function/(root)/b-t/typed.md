# typed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
typed(name: string, signatures: Record<string, ((...args: never[]) => unknown) | { referTo: { references: string[]; callback: (...fns: Array<(...args: unknown[]) => unknown>) => (...args: unknown[]) => unknown; }; } | { referToSelf: { callbac...
typed(signatures: Record<string, ((...args: never[]) => unknown) | { referTo: { references: string[]; callback: (...fns: Array<(...args: unknown[]) => unknown>) => (...args: unknown[]) => unknown; }; } | { referToSelf: { callback: (self: Type...
typed(...args: Array<string | Record<string, ((...args: never[]) => unknown) | { referTo: { references: string[]; callback: (...fns: Array<(...args: unknown[]) => unknown>) => (...args: unknown[]) => unknown; }; } | { referToSelf: { callback:...
```

**See Also:** [`buildSignature`](buildSignature.md) · [`create`](create.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md)
<!-- END GENERATED -->

The vendored typed-function dispatcher instance.

## Details

- `typed` is a callable dispatcher from the vendored `@danielsimonjr/typed-function@5.0.0-alpha.4` module. Call it as `typed(name, signatures)` to create a named typed function, or as `typed(signatures)` without a name.
- A signature map maps each signature to its implementation, and the returned function dispatches on the runtime types of the arguments for every call.
- A dispatcher instance registers custom types with `addType` and conversions with `addConversion`.
- A fresh empty dispatcher comes from [`create`](create.md). `mathTyped` of `@danielsimonjr/mathts-core` is the MathTS-preconfigured instance.
- Use a fresh instance to register types of an integration without touching the shared dispatcher.

## Examples

### Basic Examples

```ts
const ins = create();
const doubleUp = ins('double', { number: (x) => x * 2 });
doubleUp(5); // => 10
const decrement = ins({ number: (x) => x - 1 });
decrement(8); // => 7
```

## See Also

[`create`](create.md) builds an isolated instance, and [`createSafeConversionDef`](createSafeConversionDef.md) prepares the conversion defs a dispatcher registers.
