# writeCsv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/delimited-text.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/delimited-text.ts)

**Surfaces:** functions export

**Usage**

```ts
writeCsv(data: unknown, options: WriteCsvOptions = {}): string
```

**See Also:** [`readCsv`](readCsv.md) · [`readPrn`](readPrn.md) · [`writePrn`](writePrn.md)
<!-- END GENERATED -->

Write rows of values as CSV text.

## Details

- Each number keeps all its digits, so `readCsv` gives the same numbers back.
- The writer quotes strings that look numeric or contain the delimiter, a quote, a line break, or leading or trailing spaces.

## Examples

### Basic Examples

```ts
writeCsv([
  ['t', 'x, m'],
  [0, 1.5],
]); // => 't,"x, m"\n0,1.5\n'
```

### Properties and Relations

Numeric identifiers stored as strings keep their leading zeros on a round trip.

```ts
const text = writeCsv([
  ['001', 5],
  ['002', 8],
]);
readCsv(text); // => [['001', 5], ['002', 8]]
```

## See Also

[`readCsv`](readCsv.md), [`writePrn`](writePrn.md), and [`readPrn`](readPrn.md).
