# mathMLToSVG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/render/svg-math.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/render/svg-math.ts)

**Surfaces:** package root

**Usage**

```ts
mathMLToSVG(mathml: string, options?: MathSvgOptions): string
```

<!-- END GENERATED -->

Wrap a MathML fragment in an SVG document.

## Details

- `mathMLToSVG(mathml, options?)` wraps the fragment in an `<svg>` element with a `<foreignObject>` so the math stays selectable and scalable; a fragment with no `<math` element is wrapped in a `<math>` element first, and a full `<math>` document is used as is.
- `options.display` is `'block'` (the default) or `'inline'`, and `options.padding` (default 4) is extra padding in CSS pixels.
- The bounding box is estimated from the text of the markup, not typeset: the width is at least 24 plus 10 pixels per text character plus twice the padding, and the height is 36 (block) or 20 (inline) plus twice the padding. A consumer that needs pixel-perfect layout should typeset with a real engine.
- The output is one line with no separator between the elements.

## Examples

### Basic Examples

```ts
const svg = mathMLToSVG('<mi>x</mi>');
svg.startsWith('<svg '); // => true
svg.includes('<mi>x</mi>'); // => true
```

### Scope

A full `<math>` document is used as is, with no second wrapper:

```ts
const svg = mathMLToSVG('<math xmlns="http://www.w3.org/1998/Math/MathML"></math>');
(svg.match(/<math /g) || []).length; // => 1
```

Inline display with padding 2:

```ts
const svg = mathMLToSVG('<mi>x</mi>', { display: 'inline', padding: 2 });
svg.includes('display="inline"'); // => true
```

## See Also

[`toTeX`](toTeX.md) renders a render document to LaTeX. [`formatResult`](formatResult.md) renders one result as terminal text.
