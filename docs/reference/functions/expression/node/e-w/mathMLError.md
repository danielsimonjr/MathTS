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

Write a `<math>` element that reports a parse or render failure.

## Details

- Wraps the source text, escaped, in `<merror><mtext>` inside the same self-contained `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">` envelope the valid output uses. A browser shows the text as the failure.
- The input is the raw source (a formula text or a fragment), not a node: the writer never parses it, it only escapes it.

## Examples

### Basic Examples

```ts
mathMLError('<bad> input & more');
// => '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><merror><mtext>&lt;bad&gt; input &amp; more</mtext></merror></math>'
```

## See Also

[`mathMLDocument`](mathMLDocument.md) writes the valid form, [`escapeMathML`](escapeMathML.md) is the escaping itself, and [`toMathMLSymbol`](toMathMLSymbol.md) maps the symbol names.
