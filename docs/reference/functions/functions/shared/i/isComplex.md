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

Test whether a value carries the `Complex` prototype flag.

## Details

- The guard checks `Object.getPrototypeOf(x).isComplex === true` for objects. A successful test narrows the value to `Complex` so TypeScript accepts access to `re` and `im`.
- Real numbers and plain objects with `re` and `im` fields fail the test. A `Complex` with zero imaginary part still passes.

## Examples

### Basic Examples

```ts
isComplex(new Complex(2, 3)); // => true
isComplex({ re: 1, im: 2 }); // => false
isComplex(4); // => false
```

### Possible Issues

Setting a flag on an object itself leaves its prototype unchanged.

```ts
isComplex({ re: 2, im: 0, isComplex: true }); // => false
isComplex(new Complex(2, 0)); // => true
```

## See Also

[`isNumber`](isNumber.md) is the primitive-number guard of the same pair.
