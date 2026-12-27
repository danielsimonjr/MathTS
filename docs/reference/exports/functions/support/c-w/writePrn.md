# writePrn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/delimited-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/delimited-text.ts)

**Surfaces:** functions export

**Usage**

```ts
writePrn(data: unknown, options: WritePrnOptions = {}): string
```

**See Also:** [`readCsv`](readCsv.md) · [`readPrn`](readPrn.md) · [`writeCsv`](writeCsv.md)
<!-- END GENERATED -->

Write a table of numbers in columns of equal width.

## Details

- `precision` (default `4`) sets the significant digits; `columnWidth` (default `8`) sets the least width of a column.
- Every cell must be a finite number.

## Examples

### Basic Examples

```ts
writePrn([
  [1, 2.5],
  [3, 4.25],
]).includes('2.5'); // => true
```

## See Also

[`readPrn`](readPrn.md), [`writeCsv`](writeCsv.md), and [`readCsv`](readCsv.md).
