# intervalMemberQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/interval.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/interval.ts)

**Surfaces:** functions export

**Usage**

```ts
intervalMemberQ(iv: IntervalInput, x: number | IntervalInput): boolean
```

**See Also:** [`centeredInterval`](../c-1/centeredInterval.md) · [`interval`](interval.md) · [`intervalIntersection`](intervalIntersection.md) · [`intervalUnion`](intervalUnion.md) · [`isCenteredInterval`](isCenteredInterval.md) · [`isInterval`](isInterval.md)
<!-- END GENERATED -->

Membership of a point or interval in an interval (Wolfram `IntervalMemberQ`).

## Details

- `intervalMemberQ(range, x)` reports whether the point `x` — or every point of the interval `x` — lies inside the closed interval `range`, endpoints included.
- A point argument gives a boolean; an interval argument checks the containment of the whole interval.

## Examples

### Basic Examples

```ts
intervalMemberQ(interval(0, 2), 1.5); // => true
intervalMemberQ(interval(0, 2), 3); // => false
```

## See Also

[`interval`](interval.md) builds the range, and [`intervalIntersection`](intervalIntersection.md) generalizes to two ranges.
