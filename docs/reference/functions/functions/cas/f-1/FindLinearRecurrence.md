# FindLinearRecurrence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrences/linear-recurrences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrences/linear-recurrences.ts)

**Surfaces:** functions export

**Usage**

```ts
FindLinearRecurrence(list: readonly ExactEntry[], maxOrder = Infinity): number[] | null
```

**See Also:** [`FindGeneratingFunction`](FindGeneratingFunction.md) · [`LinearRecurrence`](../j-l/LinearRecurrence.md)
<!-- END GENERATED -->

The shortest linear recurrence behind a list.

## Details

- `FindLinearRecurrence(list, maxOrder?)` returns the kernel `[c1, ..., cd]` with `a(n) = c1*a(n-1) + ... + cd*a(n-d)`, or `null` when the list has no such recurrence.
- The search is exact over the rationals. A number that is no integer stands for the simplest fraction that rounds to it (`1/3` is exact).
- A list with fewer than `2*d` entries does not prove a recurrence of order `d`; `maxOrder` (default unlimited) caps the order.

## Examples

### Basic Examples

```ts
FindLinearRecurrence([1, 1, 2, 3, 5, 8]); // => [1, 1]
FindLinearRecurrence([1, 2, 6, 24, 120]); // => null
```

## See Also

[`LinearRecurrence`](../j-l/LinearRecurrence.md), [`FindSequenceFunction`](FindSequenceFunction.md), [`FindGeneratingFunction`](FindGeneratingFunction.md).
