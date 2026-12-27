# complexScalarType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/typed-values/scalar-type-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/typed-values/scalar-type-spec.ts)

**Surfaces:** functions export

**Usage**

```ts
complexScalarType(options: ComplexScalarTypeOptions = {}): ScalarTypeSpec<Complex>
```

**See Also:** [`compileScalarTyped`](compileScalarTyped.md)
<!-- END GENERATED -->

The built-in complex element type for typed scalar searches.

## Details

- Returns a `ScalarTypeSpec<Complex>` named `complex128` by default; `precision` may be `64` (default, NumPy `complex128`), `32` (`complex64`) or `16`, rounding each component to that IEEE 754 width. Any other value throws `RangeError`.
- The spec supplies `fromNumber`, the complex operator set, the row loss, and a sampler and mutator for the constants, so a search over complex values needs no further setup.
- Trees are evaluated with [`compileScalarTyped`](compileScalarTyped.md), which dispatches arithmetic through the spec's operator table.

## Examples

### Basic Examples

```ts
complexScalarType().name; // => 'complex128'
```

### Scope

```ts
let rejected = false;
try {
  complexScalarType({ precision: 48 });
} catch (e) {
  rejected = e instanceof RangeError;
}
rejected; // => true
```

## See Also

[`compileScalarTyped`](compileScalarTyped.md) evaluates against a spec, and `ScalarTypeSpec` defines a custom element type.
