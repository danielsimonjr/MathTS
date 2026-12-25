# mathMLError

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/serialization/mathml.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/serialization/mathml.ts)

**Surfaces:** package root

**Usage**

```ts
mathMLError(src: string): string
```

**See Also:** [`escapeMathML`](escapeMathML.md) · [`mathMLDocument`](mathMLDocument.md) · [`toMathMLSymbol`](toMathMLSymbol.md)
<!-- END GENERATED -->

A `<math>` document that reports a failed render.

## Details

- `mathMLError(src)` returns `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><merror><mtext>…</mtext></merror></math>`, with the source text escaped by [`escapeMathML`](escapeMathML.md) inside the `<merror>` element.
- Browsers show an `<merror>` as a highlighted error box, so a broken expression still typesets as a document instead of dropping out of the page.

## Examples

### Basic Examples

```ts
mathMLError('1 +'); // => '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><merror><mtext>1 +</mtext></merror></math>'
```

## See Also

[`mathMLDocument`](mathMLDocument.md) renders a successful document, and [`parse`](../../../functions/support/c-w/parse.md) is where a failed parse starts.
