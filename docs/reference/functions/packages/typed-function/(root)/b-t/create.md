# create

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-typed-function`](https://www.npmjs.com/package/@danielsimonjr/mathts-typed-function)

**Source:** [`packages/typed-function/src/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/packages/typed-function/src/index.ts)

**Surfaces:** package root

**Usage**

```ts
create() => VendorTypedInstance
```

**See Also:** [`buildSignature`](buildSignature.md) · [`createRobustSubtypeTest`](createRobustSubtypeTest.md) · [`createRobustTypeDef`](createRobustTypeDef.md) · [`createRobustTypeTest`](createRobustTypeTest.md) · [`createSafeConversion`](createSafeConversion.md) · [`createSafeConversionDef`](createSafeConversionDef.md) · [`createSymbolTypeDef`](createSymbolTypeDef.md) · [`createSymbolTypeTest`](createSymbolTypeTest.md)
<!-- END GENERATED -->

Creates a new, isolated typed-function dispatcher instance.

## Details

- Each call returns a fresh callable dispatcher from the vendored `@danielsimonjr/typed-function@5.0.0-alpha.4` module. Two calls return two distinct instances.
- A fresh instance holds none of the MathTS type registrations: `mathTyped` of `@danielsimonjr/mathts-core` is the pre-configured MathTS instance, and `create()` gives the empty counterpart.
- A dispatcher registers custom types with `addType` and conversions with `addConversion`, and builds typed functions from a signature map.
- Use `create()` when an integration needs its own type set and must not touch any shared dispatcher.

## Examples

### Basic Examples

```ts
const inst = create();
typeof inst === 'function'; // => true
const other = create();
inst === other; // => false
const half = inst('half', { number: (x) => x / 2 });
half(9); // => 4.5
```

## See Also

[`typed`](typed.md) is the shared vendor dispatcher, and [`createSymbolTypeDef`](createSymbolTypeDef.md) and [`createRobustTypeDef`](createRobustTypeDef.md) build the `TypeDef` objects `addType` consumes.
