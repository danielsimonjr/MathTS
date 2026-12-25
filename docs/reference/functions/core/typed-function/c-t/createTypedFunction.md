# createTypedFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed-function/mathts-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed-function/mathts-typed.ts)

**Surfaces:** package root

**Usage**

```ts
createTypedFunction<T>(name: string, signatures: { [signature: string]: (...args: never[]) => T; }, typedInstance?: TypedInstance): (...args: unknown[]) => T
```

**See Also:** [`create`](create.md) · [`createMathTSTyped`](createMathTSTyped.md) · [`initTypedWasm`](initTypedWasm.md) · [`isTypedWasmAvailable`](isTypedWasmAvailable.md) · [`mathTyped`](mathTyped.md) · [`typed`](typed.md)
<!-- END GENERATED -->

Create a typed function on the shared MathTS instance.

## Details

- `createTypedFunction(name, signatures)` declares a typed function on `mathTyped` and returns it; passing a different typed instance as the third argument declares it elsewhere.
- The signature map keys are the signature strings (`'number, number'`, `'Complex, Complex'`) and each value is the implementation for that signature; implementations declared with concrete parameter types are accepted.
- The returned callable dispatches on the MathTS types of the instance, including the automatic conversions between the numeric types.

## Options

- None.

## Examples

### Basic Examples

```ts
const twice = createTypedFunction('twice', { number: (x) => x * 2 });
twice(10); // => 20
```

## See Also

[`mathTyped`](mathTyped.md) is the instance the dispatch runs on, and [`createMathTSTyped`](createMathTSTyped.md) builds an isolated one with the same types.
