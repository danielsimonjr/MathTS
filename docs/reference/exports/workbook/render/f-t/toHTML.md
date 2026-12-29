# toHTML

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/render/html.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/render/html.ts)

**Surfaces:** package root

**Usage**

```ts
toHTML(doc: RenderDoc, options?: ToHtmlOptions): string
```

<!-- END GENERATED -->

Render a workbook export document as a self-contained HTML page with an embedded stylesheet.

## Details

- `toHTML(doc)` accepts a `RenderDoc` with an ordered list of cells and optional title, author, description and tags. Use `buildRenderDoc(workbook, null)` to include stored workbook outputs.
- Code cells display their source and any supplied output or error. The renderer escapes user text and leaves the computation to the caller.
- Pass a parser as `options.parse` to typeset equation expressions as MathML. A missing or failing parser produces a MathML error element. Chart cells with data are drawn as inline SVG.

## Examples

### Basic Examples

Export a calculation with a supplied result.

```ts
const page = toHTML({
  title: 'Rectangle area',
  cells: [{ type: 'code', content: '6 * 7', output: '42' }],
});
page.includes('<title>Rectangle area</title>'); // => true
page.includes('<div class="cell-output">42</div>'); // => true
```

### Scope

Keep less-than signs readable in a comparison and its title.

```ts
const page = toHTML({
  title: 'x < y',
  cells: [{ type: 'code', content: '3 < 5' }],
});
page.includes('<title>x &lt; y</title>'); // => true
page.includes('<code>3 &lt; 5</code>'); // => true
```

## See Also

[`toTeX`](toTeX.md) writes a LaTeX document. [`toIpynb`](toIpynb.md) writes the same cells to a Jupyter notebook.
