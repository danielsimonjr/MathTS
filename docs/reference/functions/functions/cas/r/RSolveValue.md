# RSolveValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrences/difference-root-reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrences/difference-root-reduce.ts)

**Surfaces:** functions export

**Usage**

```ts
RSolveValue(equations: string | readonly string[], value: string, n = 'n', initialConditions?: Readonly<Record<number, number>>): string
```

**See Also:** [`DifferenceRootReduce`](../d-1/DifferenceRootReduce.md)
<!-- END GENERATED -->

The value of an expression at the solution of a recurrence.

## Details

- `RSolveValue(equations, value, n?, initialConditions?)` solves the linear recurrence and returns the requested expression in the sequence as text; free constants are `C1`, `C2`, ...
- `value` is an expression in the sequence such as `'a(n)'`, `'a(10)'` or `'a(n + 1) - a(n)'`; `n` is the index (default `'n'`).
- Throws a RangeError when `value` does not contain the sequence of the equations.

## Examples

### Basic Examples

```ts
RSolveValue(['a(n+1) == 2*a(n)', 'a(0) == 3'], 'a(n)'); // => '3*2^n'
RSolveValue(['a(n+1) == 2*a(n)', 'a(0) == 3'], 'a(5)'); // => '96'
```

## See Also

[`RSolve`](RSolve.md), [`RecurrenceTable`](RecurrenceTable.md), [`solveRecurrence`](../s-1/solveRecurrence.md), [`DifferenceRootReduce`](../d-1/DifferenceRootReduce.md).
