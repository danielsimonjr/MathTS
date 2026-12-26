# createMathTSTyped

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed.ts)

**Surfaces:** package root

**Usage**

```ts
createMathTSTyped() => TypedInstance
```

**See Also:** [`createTypedFunction`](createTypedFunction.md) · [`mathTyped`](mathTyped.md) · [`registerNativeTypes`](registerNativeTypes.md)
<!-- END GENERATED -->

Create a new typed-function instance pre-configured with the MathTS types.

## Details

- `createMathTSTyped()` builds a fresh instance (`create()`), registers every MathTS type from `MATHTS_TYPES` with `addType` and installs the MathTS conversions from `MATHTS_CONVERSIONS`.
- The `addType` API of typed-function 5.x registers the WASM type masks automatically when WASM dispatch is initialized; the legacy `addTypes` API is the fallback.
- The instance dispatches on `number`, `bigint`, `boolean`, `string`, `Complex`, `BigNumber`, `Fraction` and the numeric typed arrays, and accepts automatic conversions between them (`mathTyped` is the shared instance with exactly this configuration).
- Isolated instances let code test signatures without touching the shared `mathTyped` instance.

## Examples

### Basic Examples

```ts
const myTyped = createMathTSTyped();
const sub = myTyped('sub', { 'number, number': (a, b) => a - b });
sub(9, 4); // => 5
```

### Properties and Relations

```ts
const local = createMathTSTyped();
local === mathTyped; // => false
const real = local('realPart', { Complex: (z) => z.re });
real(new Complex(2, 3)); // => 2
```

## See Also

[`mathTyped`](mathTyped.md) is the shared instance of exactly this configuration, and [`create`](create.md) builds the plain instance.
