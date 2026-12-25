# isComplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/shared/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/shared/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isComplex(x: unknown): x is Complex
```

**See Also:** [`isNumber`](isNumber.md)
<!-- END GENERATED -->

True when the value is a `Complex` instance.

## Details

- The guard reads `Object.getPrototypeOf(x).isComplex === true`, the prototype flag that the `Complex` class sets, so a plain `{ re, im }` object literal is rejected.
- Numeric values, numeric strings and the other boxed numbers (`BigNumber`, `Fraction`) return `false`. An instance of the class narrows, so a `true` branch may read `re` and `im`.
- The guard is defined locally in `functions/src/shared/is.ts` together with [`isNumber`](isNumber.md); the two run inside hot numerical loops where a cross-module re-export of the guard measured about 40% slower.

## Examples

### Basic Examples

```ts
isComplex(new Complex(2, 3)); // => true
isComplex({ re: 1, im: 2 }); // => false
isComplex(4); // => false
```

## See Also

[`isNumber`](isNumber.md) is the primitive-number guard of the same pair.
