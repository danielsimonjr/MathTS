# FindGeneratingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrences/linear-recurrences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrences/linear-recurrences.ts)

**Surfaces:** functions export

**Usage**

```ts
FindGeneratingFunction(list: readonly ExactEntry[], x: string): string | null
```

**See Also:** [`FindLinearRecurrence`](FindLinearRecurrence.md) · [`LinearRecurrence`](../j-l/LinearRecurrence.md)
<!-- END GENERATED -->

A generating function for the first terms of a sequence.

## Details

- `FindGeneratingFunction(list, x)` looks for `sum of a(n) x^n` for the first terms `a(0), a(1), ...` and returns its text, or `null` when none is found.
- The search finds rational functions (sequences with a linear recurrence) and the series whose ratio of terms is a rational function of `n`, such as `exp(x)`, `(1 - x)^(-1/2)` and `log(1 - x)`, also with zeros at regular places as in `sin(x)`.
- The rule must hold for all given entries, with more entries than free coefficients. A number that is no integer stands for the simplest fraction that rounds to it.

## Examples

### Basic Examples

```ts
FindGeneratingFunction([1, 1, 2, 3, 5, 8, 13], 'x'); // => '1/(1 - x^2 - x)'
FindGeneratingFunction([1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120], 'x'); // => 'exp(x)'
```

## See Also

[`GeneratingFunction`](../g-h/GeneratingFunction.md), [`LinearRecurrence`](../j-l/LinearRecurrence.md), [`FindSequenceFunction`](FindSequenceFunction.md).
