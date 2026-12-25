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

Wraps a node's MathML fragment in a display-mode `<math>` document.

## Details

- `mathMLDocument(node)` takes an object with a `toMathML()` method — an AST node — and returns `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">…</math>`.
- The namespace declaration makes the output self-contained: browsers typeset MathML natively, with no font files, scripts or CDN fetch.

## Examples

### Basic Examples

```ts
mathMLDocument(parse('2')); // => '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mn>2</mn></math>'
mathMLDocument(parse('x')); // => '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mi>x</mi></math>'
```

## See Also

[`parse`](../../../functions/support/c-w/parse.md) builds the node this function renders, [`mathMLError`](mathMLError.md) produces the document for a failed render instead, and [`toMathMLSymbol`](toMathMLSymbol.md) renders one symbol.
