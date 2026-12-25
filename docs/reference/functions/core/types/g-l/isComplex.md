# isComplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/complex/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/complex/complex.ts)

**Surfaces:** package root

**Usage**

```ts
isComplex(value: unknown): value is Complex
```

<!-- END GENERATED -->

Test whether a value is a `Complex` number.

## Details

- `isComplex(value)` is an `instanceof` test first and reads a prototype brand second, so a `Complex` of a second copy of the package answers true as well, and a fake object with a matching property does not.
- Real numbers and `Fraction` values answer false.

## Examples

### Basic Examples

```ts
isComplex(new Complex(1, 0)); // => true
isComplex(new Fraction(1, 2)); // => false
isComplex(5); // => false
```

## See Also

.
