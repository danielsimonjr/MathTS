# escapeMathML

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/serialization/mathml.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/serialization/mathml.ts)

**Surfaces:** package root

**Usage**

```ts
escapeMathML(s: string): string
```

**See Also:** [`mathMLDocument`](mathMLDocument.md) · [`mathMLError`](mathMLError.md) · [`toMathMLSymbol`](toMathMLSymbol.md)
<!-- END GENERATED -->

Escapes text so it is safe inside a MathML or HTML text element.

## Details

- `escapeMathML(s)` replaces `&` with `&amp;`, `<` with `&lt;` and `>` with `&gt;`. Quotation marks pass through unchanged.
- The per-node MathML renderers call it on every name and text value they write.

## Examples

### Basic Examples

```ts
escapeMathML('x < y && y > z'); // => 'x &lt; y &amp;&amp; y &gt; z'
escapeMathML('a == "b"'); // => 'a == "b"'
```

## See Also

[`toMathMLSymbol`](toMathMLSymbol.md) escapes a symbol through it, and [`mathMLDocument`](mathMLDocument.md) and [`mathMLError`](mathMLError.md) produce the documents whose text it encodes.
