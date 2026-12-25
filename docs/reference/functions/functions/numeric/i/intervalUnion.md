# intervalUnion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/interval.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/interval.ts)

**Surfaces:** functions export

**Usage**

```ts
intervalUnion(...intervals: IntervalInput[]): Interval[]
```

**See Also:** [`centeredInterval`](../c-1/centeredInterval.md) · [`interval`](interval.md) · [`intervalIntersection`](intervalIntersection.md) · [`intervalMemberQ`](intervalMemberQ.md) · [`isCenteredInterval`](isCenteredInterval.md) · [`isInterval`](isInterval.md)
<!-- END GENERATED -->

Union of intervals, coalesced (Wolfram `IntervalUnion`).

## Details

- `intervalUnion(a, b, ...)` merges the endpoint-ordered input intervals into the minimal list of disjoint intervals, joining touching or overlapping ones; the entries are `{ lo, hi }` objects or `centeredInterval`s.
- An empty input gives an empty list; the output is always sorted and coalesced.

## Examples

### Basic Examples

Overlapping intervals merge into one:

```ts
intervalUnion(interval(0, 2), interval(1, 3)); // => [{ lo: 0, hi: 3 }]
```

Disjoint intervals stay apart:

```ts
intervalUnion(interval(0, 2), interval(5, 6)); // => [{ lo: 0, hi: 2 }, { lo: 5, hi: 6 }]
```

## See Also

[`interval`](interval.md) builds the inputs, and [`intervalIntersection`](intervalIntersection.md) is the other set operation.
