# intervalIntersection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/interval.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/interval.ts)

**Surfaces:** functions export

**Usage**

```ts
intervalIntersection(...intervals: IntervalInput[]): Interval[]
```

**See Also:** [`centeredInterval`](../c-1/centeredInterval.md) · [`interval`](interval.md) · [`intervalMemberQ`](intervalMemberQ.md) · [`intervalUnion`](intervalUnion.md) · [`isCenteredInterval`](isCenteredInterval.md) · [`isInterval`](isInterval.md)
<!-- END GENERATED -->

Intersection of intervals (Wolfram `IntervalIntersection`).

## Details

- `intervalIntersection(a, b, ...)` returns the interval list common to every input, as sorted `{ lo, hi }` objects; disjoint inputs give an empty list.
- Overlap tests alone run in `intervalMemberQ` on a single interval.

## Examples

### Basic Examples

```ts
intervalIntersection(interval(0, 2), interval(1, 3)); // => [{ lo: 1, hi: 2 }]
```

Disjoint inputs intersect to nothing:

```ts
intervalIntersection(interval(0, 2), interval(5, 6)); // => []
```

## See Also

[`intervalUnion`](intervalUnion.md) merges instead, and [`interval`](interval.md) builds the inputs.
