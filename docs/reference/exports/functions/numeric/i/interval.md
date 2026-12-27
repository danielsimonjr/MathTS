# interval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/interval.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/interval.ts)

**Surfaces:** functions export

**Usage**

```ts
interval(lo: number, hi: number): Interval
```

**See Also:** [`centeredInterval`](../c-1/centeredInterval.md) · [`intervalIntersection`](intervalIntersection.md) · [`intervalMemberQ`](intervalMemberQ.md) · [`intervalUnion`](intervalUnion.md) · [`isCenteredInterval`](isCenteredInterval.md) · [`isInterval`](isInterval.md)
<!-- END GENERATED -->

Interval with outward rounding.

## Details

- `interval(lo, hi)` builds a closed interval whose endpoints round outward — a relative epsilon plus one ULP — so any real arithmetic on the endpoints contains the true result inside the result.
- Infinite endpoints mean an unbounded side; an overflowing endpoint stays finite and a `NaN` endpoint means no bound on that side.
- The class carries the guaranteed arithmetic in its methods, and `intervalUnion`, `intervalIntersection` and `intervalMemberQ` give the set operations.
- [`isInterval`](isInterval.md) checks the type.

## Examples

### Basic Examples

```ts
const a = interval(1, 2);
a.lo; // => 1
a.hi; // => 2
isInterval(a); // => true
```

## See Also

[`centeredInterval`](../c-1/centeredInterval.md) is the center-radius form, and [`intervalIntersection`](intervalIntersection.md), [`intervalUnion`](intervalUnion.md), [`intervalMemberQ`](intervalMemberQ.md) the set operations.
