# foldNumberLeaves

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/ordered-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/ordered-reductions.ts)

**Surfaces:** package root

**Usage**

```ts
foldNumberLeaves(items: unknown[], step: (acc: number, value: number) => number, empty?: number): number
```

**See Also:** [`countNumberLeaves`](countNumberLeaves.md) · [`orderedSquaredDeviations`](orderedSquaredDeviations.md) · [`productNumberLeaves`](productNumberLeaves.md) · [`sumNumberLeaves`](sumNumberLeaves.md)
<!-- END GENERATED -->

Folds the numeric leaves of nested data from left to right with a caller-supplied step function.

## Details

- The first leaf initializes the fold, so `step` never sees a seed the caller did not give: signed zero and the order of floating-point operations are preserved. Inputs must contain only numbers and nested arrays.
- `empty` is the fallback when there is no leaf at all, `0` by default; [`sumNumberLeaves`](sumNumberLeaves.md) and [`productNumberLeaves`](productNumberLeaves.md) are the `+` and `*` variants, each as its own loop because a shared step function is not inlined.
- A flat array (the usual case) runs one loop without recursion; nested data takes a recursive walk in input order.

## Examples

### Basic Examples

```ts
foldNumberLeaves([1, 2, 3], (a, b) => a - b); // => -4
foldNumberLeaves([1, [2, 3]], (a, b) => `${a}${b}`); // => '123'
foldNumberLeaves([], (a, b) => Math.max(a, b), -Infinity); // => -Infinity
```

## See Also

[`sumNumberLeaves`](sumNumberLeaves.md) and [`productNumberLeaves`](productNumberLeaves.md) are the dedicated folds, and [`countNumberLeaves`](countNumberLeaves.md) validates the leaf structure such a fold receives.
