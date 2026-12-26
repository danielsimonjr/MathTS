# isTypedScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/entry-rule.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/entry-rule.ts)

**Surfaces:** package root

**Usage**

```ts
isTypedScalar(value: unknown): boolean
```

**See Also:** [`implicitNumber`](implicitNumber.md)
<!-- END GENERATED -->

Tell whether a value is a `BigNumber`, `Fraction` or `Complex` scalar.

## Details

- Exactly the three scalar types that mathjs computes with in their own type instead of converting them to a `number`, so solvers read them through the typed entries of [`readRightHandSide`](../q-r/readRightHandSide.md).
- Numbers, numeric strings, booleans and bigints are `false`; numeric strings convert through [`implicitNumber`](implicitNumber.md), and bigints convert too.

## Examples

### Basic Examples

```ts
isTypedScalar(new Complex(1, 2)); // => true
isTypedScalar(new Fraction(1, 2)); // => true
isTypedScalar(1); // => false
isTypedScalar('1'); // => false
isTypedScalar(null); // => false
```

## See Also

[`implicitNumber`](implicitNumber.md), [`readRightHandSide`](../q-r/readRightHandSide.md).
