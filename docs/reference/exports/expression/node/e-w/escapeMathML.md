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

Escape text for a MathML or HTML text node.

## Details

- Replaces `&` with `&amp;`, `<` with `&lt;` and `>` with `&gt;`. Quotes pass through unchanged. Use the result for element text only. Attribute values require separate escaping.
- The MathML serializers run every symbol name, number spelling and error text through this before they place it in an element, so a symbol name holding `<` renders literally.

## Examples

### Basic Examples

```ts
escapeMathML('<a & b>'); // => '&lt;a &amp; b&gt;'
escapeMathML('"x"'); // => '"x"'
```

## See Also

[`toMathMLSymbol`](toMathMLSymbol.md) escapes the name it maps, [`mathMLError`](mathMLError.md) escapes the source it reports, and [`mathMLDocument`](mathMLDocument.md) wraps a rendered fragment.
