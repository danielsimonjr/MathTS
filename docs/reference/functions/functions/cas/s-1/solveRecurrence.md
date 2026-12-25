# solveRecurrence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrence-equations/recurrence-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrence-equations/recurrence-table.ts)

**Surfaces:** functions export

**Usage**

```ts
solveRecurrence(equations: string | readonly string[], func: string, variable = 'n'): RecurrenceSolution
```

**See Also:** [`RecurrenceTable`](../r/RecurrenceTable.md)
<!-- END GENERATED -->

Solve a linear recurrence (MATLAB-style name).

## Details

- `solveRecurrence(equations, func, variable?)` solves the recurrence and returns `{ expression, constants }`; the index defaults to `'n'`.

## Examples

### Basic Examples

```ts
solveRecurrence(['f(n+2) = f(n+1) + f(n)', 'f(0) = 0', 'f(1) = 1'], 'f').expression; // => 'sqrt(5)*(1/2 + sqrt(5)/2)^n/5 - sqrt(5)*(1/2 - sqrt(5)/2)^n/5'
```

### See Also

`[RSolve](../r/RSolve.md)`, `[RSolveValue](../r/RSolveValue.md)`, `[RecurrenceTable](../r/RecurrenceTable.md)`
