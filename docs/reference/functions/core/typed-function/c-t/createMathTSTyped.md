# createMathTSTyped

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed-function/mathts-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed-function/mathts-typed.ts)

**Surfaces:** package root

**Usage**

```ts
createMathTSTyped(): TypedInstance
```

**See Also:** [`create`](create.md) · [`createTypedFunction`](createTypedFunction.md) · [`initTypedWasm`](initTypedWasm.md) · [`isTypedWasmAvailable`](isTypedWasmAvailable.md) · [`mathTyped`](mathTyped.md) · [`typed`](typed.md)
<!-- END GENERATED -->

Create a new typed-function instance pre-configured with the MathTS types.

## Details

- `createMathTSTyped()` builds a fresh instance (`create()`), registers every MathTS type from `MATHTS_TYPES` with `addType` and installs the MathTS conversions from `MATHTS_CONVERSIONS`.
- The `addType` API of typed-function 5.x registers the WASM type masks automatically when WASM dispatch is initialized; the legacy `addTypes` API is the fallback.
- The instance dispatches on `number`, `bigint`, `boolean`, `string`, `Complex`, `BigNumber`, `Fraction` and the numeric typed arrays, and accepts automatic conversions between them (`mathTyped` is the shared instance with exactly this configuration).
- Isolated instances let code test signatures without touching the shared `mathTyped` instance.

## Options

- None.

## Examples

### Basic Examples

```ts
const myTyped = createMathTSTyped();
const sub = myTyped('sub', { 'number, number': (a, b) => a - b });
sub(9, 4); // => 5
```

### Properties & Relations

```ts
typeof createMathTSTyped(); // => 'function'
```

## See Also

[`mathTyped`](mathTyped.md) is the shared instance of exactly this configuration, and [`create`](create.md) builds the plain instance.
