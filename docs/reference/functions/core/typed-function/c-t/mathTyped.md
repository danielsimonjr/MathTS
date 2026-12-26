# mathTyped

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed.ts)

**Surfaces:** package root

**Usage**

```ts
mathTyped<Signatures extends SignatureRecord>(name: string, signatures: Signatures): TypedResult<{ Complex: Complex; Fraction: Fraction; BigNumber: BigNumber; }, Signatures>
mathTyped<Signatures extends SignatureRecord>(signatures: Signatures): TypedResult<{ Complex: Complex; Fraction: Fraction; BigNumber: BigNumber; }, Signatures>
mathTyped(...args: Array<string | SignatureRecord | TypedFunction | (SignatureImpl & { signature: string; })>): TypedFunction
```

**See Also:** [`createMathTSTyped`](createMathTSTyped.md) · [`createTypedFunction`](createTypedFunction.md) · [`registerNativeTypes`](registerNativeTypes.md)
<!-- END GENERATED -->

The shared typed-function instance with the MathTS types.

## Details

- `mathTyped` is a typed dispatch function created once by `createMathTSTyped()`; every typed function of the package declares its signatures on it.
- Calling `mathTyped(name, signatures)` returns a typed function that dispatches on `number`, `bigint`, `boolean`, `string`, `Complex`, `BigNumber`, `Fraction` and the numeric typed arrays, with the automatic conversions between them.
- The instance methods are typed-function's: `find` reads the implementation of a signature, `resolve` reports which signature would run, `convert` converts a value to a registered target type, and `referTo` / `referToSelf` share implementations between signatures.
- `mathTyped('add', {...})` with only a signature map builds an anonymous typed function.

## Examples

### Basic Examples

```ts
const add = mathTyped('add', {
  'number, number': (a, b) => a + b,
  'Complex, Complex': (a, b) => a.add(b),
});
add(1, 2); // => 3
add(new Complex(1, 2), new Complex(3, 4)).re; // => 4
add(new Complex(1, 2), new Complex(3, 4)).im; // => 6
```

### Automatic Conversions

```ts
const add = mathTyped('add', {
  'number, number': (a, b) => a + b,
  'Complex, Complex': (a, b) => a.add(b),
});
add(1, new Complex(2, 3)).re; // => 3
add(1, new Complex(2, 3)).im; // => 3
```

### Properties and Relations

```ts
const diff = mathTyped('difference', { 'number, number': (x, y) => x - y });
mathTyped.isTypedFunction(diff); // => true
mathTyped.find(diff, 'number, number')(8, 3); // => 5
```

## See Also

[`createMathTSTyped`](createMathTSTyped.md) builds isolated instances with the same configuration, [`typed`](typed.md) is the vendored default instance without the MathTS types, and [`createTypedFunction`](createTypedFunction.md) is the plain helper on this instance.
