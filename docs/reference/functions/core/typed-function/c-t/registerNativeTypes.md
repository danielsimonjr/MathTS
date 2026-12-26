# registerNativeTypes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed.ts)

**Surfaces:** package root

**Usage**

```ts
registerNativeTypes() => void
```

**See Also:** [`createMathTSTyped`](createMathTSTyped.md) · [`createTypedFunction`](createTypedFunction.md) · [`mathTyped`](mathTyped.md)
<!-- END GENERATED -->

Set the mathjs duck-typing markers on the native class prototypes.

## Details

- `registerNativeTypes()` defines a non-writable, non-enumerable and non-configurable `type` property on the `Complex`, `Fraction` and `BigNumber` prototypes when it is missing.
- The values are the strings `'Complex'`, `'Fraction'` and `'BigNumber'` — the markers the mathjs factory code checks as `x.isComplex === true && x.type === 'Complex'` and its siblings, so mathjs-style duck typing works against the native classes.
- The first call does the work; later calls do nothing.

## Options

- None.

## Examples

### Basic Examples

```ts
registerNativeTypes();
new Complex(1, 2).type; // => 'Complex'
new Fraction(1, 2).type; // => 'Fraction'
```

### Properties & Relations

```ts
registerNativeTypes();
registerNativeTypes();
new BigNumber(1).type; // => 'BigNumber'
```

## See Also

[`mathTyped`](mathTyped.md) is the dispatch instance whose registry the markers serve, and the [function reference](../../../../functions.md) lists the type guards of the same types.
