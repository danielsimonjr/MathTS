# RecurrenceTable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrence-equations/recurrence-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrence-equations/recurrence-table.ts)

**Surfaces:** functions export

**Usage**

```ts
RecurrenceTable(equations: string | readonly string[], functions: string, range: readonly [string, number, number], options?: { exact?: false }): number[]
RecurrenceTable(equations: string | readonly string[], functions: string, range: readonly [string, number, number], options: { exact: true }): string[]
RecurrenceTable(equations: string | readonly string[], functions: string | readonly string[], range: readonly [string, number, number], options?: RecurrenceTableOptions): number[] | string[] | number[][] | string[][]
RecurrenceTable(equations: string | readonly string[], functions: string | readonly string[], range: readonly [string, number, number], options: RecurrenceTableOptions = {}): number[] | string[] | number[][] | string[][]
```

**See Also:** [`solveRecurrence`](../s-1/solveRecurrence.md)
<!-- END GENERATED -->

The values of a recurrence over a range of indices.

## Details

- `RecurrenceTable(equations, functions, [index, first, last], options?)` gives the values of the sequence for `first..last`: one list per name for a list of names.
- `options.exact: true` returns exact values as text.
- Throws a RangeError when a start value is missing.

## Examples

### Basic Examples

```ts
RecurrenceTable(['a(n+1) = 3*a(n)', 'a(1) = 7'], 'a', ['n', 1, 4]); // => [7, 21, 63, 189]
```

## See Also

[`RSolve`](RSolve.md), [`RSolveValue`](RSolveValue.md), [`LinearRecurrence`](../j-l/LinearRecurrence.md).
