# create

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed-function/mathts-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed-function/mathts-typed.ts)

**Surfaces:** package root

**Usage**

```ts
create() => TypedInstance
```

**See Also:** [`createMathTSTyped`](createMathTSTyped.md) · [`createTypedFunction`](createTypedFunction.md) · [`initTypedWasm`](initTypedWasm.md) · [`isTypedWasmAvailable`](isTypedWasmAvailable.md) · [`mathTyped`](mathTyped.md) · [`typed`](typed.md)
<!-- END GENERATED -->

Create a new isolated typed-function instance.

## Details

- `create()` returns a fresh typed-function instance with no shared state with the default `typed` instance or with `mathTyped`.
- The instance dispatches on the basic JavaScript types (`number`, `string`, `boolean`, `Array`, `Object` and the other built-ins of the vendored typed-function), not on the MathTS numeric types; `createMathTSTyped()` is the configurator for those.
- Two `create()` calls return distinct instances, so one instance's `addType` and `addConversion` calls never leak into another.
- The instance carries the full typed-function surface: `addType`, `addConversions`, `find`, `findSignature`, `resolve`, `convert`, `isTypedFunction`, `referTo`, `referToSelf`, `createError` and the rest.

## Options

- None.

## Examples

### Basic Examples

```ts
const t2 = create();
const square = t2('square', { number: (x) => x * x });
square(5); // => 25

// Two calls hold two distinct universes
create() !== create(); // => true
```

## See Also

[`createMathTSTyped`](createMathTSTyped.md) pre-configures an instance with the MathTS numeric types, and [`typed`](typed.md) is the shared default instance.
