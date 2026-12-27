# readPrn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/delimited-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/delimited-text.ts)

**Surfaces:** functions export

**Usage**

```ts
readPrn(text: string): number[][]
```

**See Also:** [`readCsv`](readCsv.md) · [`writeCsv`](writeCsv.md) · [`writePrn`](writePrn.md)
<!-- END GENERATED -->

Read a table of numbers separated by spaces, tabs, commas, or semicolons.

## Details

- Returns rows all of the same length.
- Throws a `SyntaxError` for a cell that is not a number or for rows of different lengths.

## Examples

### Basic Examples

```ts
readPrn('1 2 3\n4 5 6'); // => [[1, 2, 3], [4, 5, 6]]
```

## See Also

[`writePrn`](writePrn.md), [`readCsv`](readCsv.md), and [`writeCsv`](writeCsv.md).
