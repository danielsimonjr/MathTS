# mathMLDocument

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/serialization/mathml.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/serialization/mathml.ts)

**Surfaces:** package root

**Usage**

```ts
mathMLDocument(node: { toMathML(): string; }): string
```

**See Also:** [`escapeMathML`](escapeMathML.md) · [`mathMLError`](mathMLError.md) · [`toMathMLSymbol`](toMathMLSymbol.md)
<!-- END GENERATED -->

Wrap a rendered MathML fragment in a self-contained `<math>` element.

## Details

- Takes anything with a `toMathML()` method — every parsed node has one — and returns the fragment between `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">` and `</math>`. Browsers type-set MathML natively, so the output needs no fonts, scripts or CDN.
- For a node that failed to render, `mathMLError` writes the `<merror>` form this writer does not.

## Examples

### Basic Examples

```ts
const mnode = parse('2 + 3');
mathMLDocument(mnode);
// => '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mn>2</mn><mo>+</mo><mn>3</mn></mrow></math>'
```

## See Also

[`mathMLError`](mathMLError.md) writes the error form, [`escapeMathML`](escapeMathML.md) escapes the text inside, and [`toMathMLSymbol`](toMathMLSymbol.md) maps the symbol names.
