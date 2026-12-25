# isDual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/dual/dual.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/dual/dual.ts)

**Surfaces:** package root

**Usage**

```ts
isDual(x: unknown): x is Dual
```

<!-- END GENERATED -->

Test whether a value is a Dual.

## Details

- `isDual(x)` is `true` for a `Dual` of this copy of the package and for a dual number of a second copy of the package, which carries the same prototype brand.
- The `instanceof` test is the fast path; the brand test decides for every other value, so the guard survives multiple package copies loaded in one process.
- A plain object, a number or any other value fails the test.

## Options

- None.

## Examples

### Basic Examples

```ts
isDual(new Dual(1, 0)); // => true
```

### Properties & Relations

```ts
isDual({ value: 2, deriv: 1 }); // => false
isDual(5); // => false
```

## See Also

The dual numbers feed the forward-mode autodiff of `@danielsimonjr/mathts-autograd`, whose [function reference](../../../../functions.md) describes the consumer side.
