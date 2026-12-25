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

Render a symbol name as a MathML `<mi>` element, mapped through the Greek table.

## Details

- A name on the Greek list (`alpha` … `Omega`) renders its glyph: `'pi'` gives `<mi>π</mi>`. Any other name renders escaped in plain `<mi>`.
- One underscore splits a subscript: `'x_1'` gives `<msub><mi>x</mi><mn>1</mn></msub>` (digits render as `<mn>`), and `'x_abc'` gives `<msub><mi>x</mi><mi>abc</mi></msub>`. A leading or trailing underscore, or two, is just a name: it renders whole.
- This is the name-side writer the parsed nodes use; it never takes a node.

## Examples

### Basic Examples

```ts
toMathMLSymbol('pi'); // => '<mi>π</mi>'
toMathMLSymbol('x_1'); // => '<msub><mi>x</mi><mn>1</mn></msub>'
toMathMLSymbol('x_abc'); // => '<msub><mi>x</mi><mi>abc</mi></msub>'
```

## See Also

[`escapeMathML`](escapeMathML.md) escapes the parts this writes, and [`mathMLDocument`](mathMLDocument.md) wraps a rendered fragment.
