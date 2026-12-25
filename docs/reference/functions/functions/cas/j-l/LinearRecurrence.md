# LinearRecurrence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrences/linear-recurrences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrences/linear-recurrences.ts)

**Surfaces:** functions export

**Usage**

```ts
LinearRecurrence(kernel: readonly bigint[], init: readonly bigint[], n: number | readonly [number, number]): bigint[]
LinearRecurrence(kernel: readonly number[], init: readonly number[], n: number | readonly [number, number]): number[]
LinearRecurrence(kernel: readonly number[] | readonly bigint[], init: readonly number[] | readonly bigint[], n: number | readonly [number, number]): number[] | bigint[]
```

**See Also:** [`FindGeneratingFunction`](../f-1/FindGeneratingFunction.md) · [`FindLinearRecurrence`](../f-1/FindLinearRecurrence.md)
<!-- END GENERATED -->

The terms of a linear recurrence.

## Details

- `LinearRecurrence(kernel, init, n)` gives the terms of `a(n) = c1*a(n-1) + ... + cd*a(n-d)` from the kernel coefficients and the first `d` initial values; with more `init` entries, the last `d` start the recurrence.
- `n` is the number of terms, or `[first, last]` for a range of indices from 1.
- All entries as bigints give exact terms of any size; numbers give rounded terms.

## Examples

### Basic Examples

```ts
LinearRecurrence([1, 1], [1, 1], 6); // => [1, 1, 2, 3, 5, 8]
LinearRecurrence([1n, 1n], [1n, 1n], [100, 100]); // => [354224848179261915075n]
```

## See Also

[`FindLinearRecurrence`](../f-1/FindLinearRecurrence.md), [`RSolveValue`](../r/RSolveValue.md), [`RecurrenceTable`](../r/RecurrenceTable.md).
