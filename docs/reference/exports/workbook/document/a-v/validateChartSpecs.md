# validateChartSpecs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/charts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/charts.ts)

**Surfaces:** package root

**Usage**

```ts
validateChartSpecs(workbook: Workbook, parseChart?: typeof parseYamlSafe): string[]
```

<!-- END GENERATED -->

Check the visualization cells in a workbook and return a list of problems with their specifications and data references.

## Details

- `validateChartSpecs(workbook)` examines only visualization cells. An empty array means the checks passed. The function neither runs the referenced cells nor draws the charts.
- The default `plot` renderer accepts line, scatter and bar charts. Both `x.data` and `y.data` are required. A string in either field names a cell.
- A `fourjs` specification needs a supported `sceneType`. A `sciengjs` specification needs a supported `engine` or `format` and either inline `source` or a `data` cell reference.
- An optional second argument supplies a parser for each visualization cell’s text. A parser exception becomes a diagnostic for the cell.

## Examples

### Basic Examples

Validate a diagram with inline DOT source.

```ts
const { workbook } = parseWorkbookDocument({
  version: '2.0',
  cells: [
    {
      id: 'network',
      visualization: { renderer: 'sciengjs', engine: 'dot', source: 'digraph { A -> B }' },
    },
  ],
});
if (!workbook) throw new Error('Invalid workbook');
validateChartSpecs(workbook); // => []
```

### Possible Issues

Find a chart whose vertical axis refers to a missing data cell.

```ts
const { workbook } = parseWorkbookDocument({
  cells: [
    { id: 'trend', visualization: { type: 'line', x: { data: [1, 2] }, y: { data: 'height' } } },
  ],
});
if (!workbook) throw new Error('Invalid workbook');
validateChartSpecs(workbook); // => ['Cell "trend": chart y.data references unknown cell "height"']
```

## See Also

[`parseWorkbookDocument`](parseWorkbookDocument.md) converts a decoded document into a workbook. [`validateWorkbookObject`](validateWorkbookObject.md) checks the structure of an in-memory workbook.
