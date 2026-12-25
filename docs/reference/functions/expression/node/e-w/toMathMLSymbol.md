# toMathMLSymbol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/serialization/mathml.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/serialization/mathml.ts)

**Surfaces:** package root

**Usage**

```ts
toMathMLSymbol(name: string): string
```

**See Also:** [`escapeMathML`](escapeMathML.md) · [`mathMLDocument`](mathMLDocument.md) · [`mathMLError`](mathMLError.md)
<!-- END GENERATED -->

Renders a symbol name as a MathML `<mi>` element, with Greek glyphs and `name_sub` subscripts.

## Details

- `toMathMLSymbol(name)` maps a Greek name to its glyph (`alpha` → `α`, `Gamma` → `Γ`) and escapes every other name with [`escapeMathML`](escapeMathML.md).
- A name shaped `base_sub` with an interior underscore becomes `<msub>`: the base keeps the `mi` treatment, and a numeric subscript becomes an `<mn>`, any other subscript an `<mi>`.
- A leading or trailing underscore never splits the name.

## Examples

### Basic Examples

```ts
toMathMLSymbol('alpha'); // => '<mi>α</mi>'
toMathMLSymbol('x'); // => '<mi>x</mi>'
toMathMLSymbol('x_2'); // => '<msub><mi>x</mi><mn>2</mn></msub>'
toMathMLSymbol('alpha_2'); // => '<msub><mi>α</mi><mn>2</mn></msub>'
```

## See Also

[`escapeMathML`](escapeMathML.md) does the text escaping behind it, and [`mathMLDocument`](mathMLDocument.md) wraps a rendered node in a `<math>` document.
