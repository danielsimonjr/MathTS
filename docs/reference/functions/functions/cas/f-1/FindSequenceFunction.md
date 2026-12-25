# FindSequenceFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/find-patterns.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/find-patterns.ts)

**Surfaces:** functions export

**Usage**

```ts
FindSequenceFunction(values: ReadonlyArray<number | string | readonly [number, number | string]>, variable = 'n'): string | null
```

**See Also:** [`FindRepeat`](FindRepeat.md) · [`FindTransientRepeat`](FindTransientRepeat.md)
<!-- END GENERATED -->

A formula that gives the values of a list.

## Details

- `FindSequenceFunction(values, n?)` looks for `f(n)` that gives the list for consecutive `n = 1, 2, ...` from an integer, or an index-value pair list.
- It tries rational functions, solutions of linear recurrences with constant coefficients (sums of polynomials times powers) and products of gamma functions and powers. A form counts only when the list has at least two values more than the form has free numbers.
- Values can be integers, or exact values such as `'1/3'`.
- Returns the formula as text, or `null` when no form fits (at least three values are needed).

## Examples

### Basic Examples

```ts
FindSequenceFunction([1, 4, 9, 16, 25]); // => 'n^2'
FindSequenceFunction([1, 2, 6, 24, 120, 720]); // => 'gamma(n + 1)'
```

## See Also

[`FindLinearRecurrence`](FindLinearRecurrence.md), [`FindGeneratingFunction`](FindGeneratingFunction.md), [`LinearRecurrence`](../j-l/LinearRecurrence.md).
