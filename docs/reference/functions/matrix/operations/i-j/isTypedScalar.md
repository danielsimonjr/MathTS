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

Test for a typed scalar that the matrix readers keep in their own type.

## Details

- `isTypedScalar(value)` is `true` for a `BigNumber`, a `Fraction` or a `Complex`: the three types mathjs computes with instead of converting them to `number`.
- The decomposition reader and the right-hand-side reader use this test as the boundary of the implicit to-number rule of [`implicitNumber`](implicitNumber.md): outside the three types every entry converts.
- Anything else — a number, a string, a boolean, a bigint, an array — returns `false`.

## Examples

### Basic Examples

```ts
isTypedScalar(new BigNumber(1)); // => true
isTypedScalar(new Complex(1, 2)); // => true
isTypedScalar(3); // => false
```

## See Also

[`implicitNumber`](implicitNumber.md) is the conversion rule on the other side of the boundary.
