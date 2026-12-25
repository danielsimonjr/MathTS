# isFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/fraction/fraction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/fraction/fraction.ts)

**Surfaces:** package root

**Usage**

```ts
isFraction(value: unknown): value is Fraction
```

**See Also:** [`rationalPow`](../r-u/rationalPow.md)
<!-- END GENERATED -->

Test whether a value is a `Fraction`.

## Details

- `isFraction(value)` is an `instanceof` test first and reads a prototype brand second, so a `Fraction` of a second copy of the package answers true as well.
- `Complex` values and plain numbers answer false.

## Examples

### Basic Examples

```ts
isFraction(new Fraction(1, 2)); // => true
isFraction(new Complex(2, 3)); // => false
isFraction(0.5); // => false
```

## See Also

.
