# frontToLatexTable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/front-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/front-export.ts)

**Surfaces:** functions export

**Usage**

```ts
frontToLatexTable(scored: readonly ScoredCandidate<ScalarNode>[], options?: FrontLatexTableOptions): string
```

**See Also:** [`frontToJson`](frontToJson.md)
<!-- END GENERATED -->

Render a scored front as a LaTeX `tabular` with complexity, loss, score, and equation columns.

## Details

- Each equation cell is wrapped in math-mode `$ ... $`; a `null` score (unscored row) is an empty cell.
- `precision` (default `6`) sets the significant digits of the loss and score cells.

## Examples

### Basic Examples

```ts
frontToLatexTable([{ complexity: 1, loss: 0.5, score: 0, item: scalar.symbol('x') }]).includes(
  'equation'
); // => true
```

## See Also

[`frontToJson`](frontToJson.md), `scalar`, and [`unitTable`](unitTable.md).
