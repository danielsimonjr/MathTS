# DifferenceRootReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrences/difference-root-reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrences/difference-root-reduce.ts)

**Surfaces:** functions export

**Usage**

```ts
DifferenceRootReduce(expr: string, n: string): DifferenceRootReduction
```

**See Also:** [`RSolveValue`](../r/RSolveValue.md)
<!-- END GENERATED -->

The linear recurrence of lowest order behind a sequence.

## Details

- `DifferenceRootReduce(expr, n)` returns a record: `recurrence` (the linear recurrence with polynomial coefficients of the lowest order that the rules find), `initial` (the initial values), and the `DifferenceRoot` object.
- The rules cover sums and products of rational functions, powers `r^n`, factorials, gamma functions, binomials, sines of `n`, and powers of `harmonicNumber(n)` and `fibonacci(n)`.
- The expression must hold no other symbol.
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
DifferenceRootReduce('n!', 'n').recurrence; // => 'y(n)*(-n - 1) + y(n + 1) = 0'
```

## See Also

[`RSolveValue`](../r/RSolveValue.md), [`RecurrenceTable`](../r/RecurrenceTable.md), [`FindGeneratingFunction`](../f-1/FindGeneratingFunction.md).
