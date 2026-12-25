# countNumberLeaves

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/ordered-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/ordered-reductions.ts)

**Surfaces:** package root

**Usage**

```ts
countNumberLeaves(items: unknown[]): number
```

**See Also:** [`foldNumberLeaves`](foldNumberLeaves.md) · [`orderedSquaredDeviations`](orderedSquaredDeviations.md) · [`productNumberLeaves`](productNumberLeaves.md) · [`sumNumberLeaves`](sumNumberLeaves.md)
<!-- END GENERATED -->

Counts the numeric leaves of nested data, or reports `-1` when a leaf is not a number.

## Details

- A leaf is a number; an array recurses. Any other value (a string, `null`, a complex, a BigNumber) makes the whole count `-1`, so the callers can reject the input before reducing it.
- One count walk replaces a flatten plus a `length` read, so the reducers ([`sumNumberLeaves`](sumNumberLeaves.md), [`productNumberLeaves`](productNumberLeaves.md)) can validate and reduce without building an intermediate array.

## Examples

### Basic Examples

```ts
countNumberLeaves([1, [2, 3], [4, [5, 6]]]); // => 6
countNumberLeaves([]); // => 0
countNumberLeaves([1, ['x']]); // => -1
```

## See Also

[`sumNumberLeaves`](sumNumberLeaves.md), [`productNumberLeaves`](productNumberLeaves.md) and [`foldNumberLeaves`](foldNumberLeaves.md) reduce the same leaf structure.
