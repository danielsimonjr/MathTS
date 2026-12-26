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

- Unquoted numeric fields become numbers. Quoted fields remain strings. Set `numbers: false` to keep numeric-looking identifiers as text.
- `rows` and `cols` count from one. A single index starts a range that extends to the last row or column. `delimiter` defaults to a comma, and `empty` supplies a value for missing cells.

## Examples

### Basic Examples

```ts
readCsv('t,"x, m"\n0,1.5\n1,2'); // => [['t', 'x, m'], [0, 1.5], [1, 2]]
```

### Options

Skip the header row and extract the second column.

```ts
readCsv('id,count\n001,5\n002,8', { rows: 2, cols: 2 }); // => [[5], [8]]
```

## See Also

[`writeCsv`](writeCsv.md), [`readPrn`](readPrn.md), and [`writePrn`](writePrn.md).
