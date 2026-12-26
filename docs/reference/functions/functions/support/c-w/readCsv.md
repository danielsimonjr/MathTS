# readCsv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/delimited-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/delimited-text.ts)

**Surfaces:** functions export

**Usage**

```ts
readCsv<E = string>(text: string, options: ReadCsvOptions<E> = {}): Array<Array<CsvCell | E>>
```

**See Also:** [`readPrn`](readPrn.md) · [`writeCsv`](writeCsv.md) · [`writePrn`](writePrn.md)
<!-- END GENERATED -->

Read CSV text into rows of cells of equal length.

## Details

- A cell that is a number gives a number; a quoted cell stays text.
- `delimiter` (default `,`), `rows`/`cols` (counted from 1), `empty`, and `numbers` control parsing.

## Examples

### Basic Examples

```ts
readCsv('t,"x, m"\n0,1.5\n1,2'); // => [['t', 'x, m'], [0, 1.5], [1, 2]]
```

## See Also

[`writeCsv`](writeCsv.md), [`readPrn`](readPrn.md), and [`writePrn`](writePrn.md).
