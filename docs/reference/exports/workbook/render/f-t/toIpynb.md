# toIpynb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/render/ipynb.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/render/ipynb.ts)

**Surfaces:** package root

**Usage**

```ts
toIpynb(doc: RenderDoc): string
```

<!-- END GENERATED -->

Convert a workbook export document to a Jupyter notebook and return its JSON text.

## Details

- `toIpynb(doc)` accepts a `RenderDoc`. Use `buildRenderDoc(workbook, null)` to include stored workbook results. The export copies the supplied values without running cells.
- The notebook uses nbformat 4.5. Every cell has a unique ID of up to 64 characters. Valid source IDs are preserved. Missing, duplicate or invalid IDs receive stable replacements. Markdown cells remain Markdown. Other cells become code cells with MathTS source, and rendered charts use SVG display data.
- Ordinary outputs and completed assertions receive sequential execution counts. A cell without a result has a null count. Failed computations can carry a Jupyter error output.
- The notebook stores title, author, description and tags under `metadata.mathts` when supplied.

## Examples

### Basic Examples

Inspect a stored calculation in the notebook JSON.

```ts
const json = toIpynb({
  title: 'Area',
  cells: [{ type: 'code', content: '6 * 7', output: '42' }],
});
const notebook = JSON.parse(json);
notebook.nbformat; // => 4
notebook.metadata.mathts.title; // => 'Area'
notebook.cells[0].outputs[0].data['text/plain']; // => ['42']
```

### Scope

Keep a Markdown heading and a calculation that has yet to run.

```ts
const notebook = JSON.parse(
  toIpynb({
    cells: [
      { type: 'markdown', content: '# Radius' },
      { type: 'code', content: 'sqrt(25)' },
    ],
  })
);
notebook.cells[0].cell_type; // => 'markdown'
notebook.cells[1].execution_count; // => null
notebook.cells[1].outputs; // => []
```

## See Also

[`toHTML`](toHTML.md) produces a page for a browser. [`toTeX`](toTeX.md) prepares the document for typesetting.
