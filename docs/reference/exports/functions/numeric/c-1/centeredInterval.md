# centeredInterval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/interval.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/interval.ts)

**Surfaces:** functions export

**Usage**

```ts
centeredInterval(center: number, radius: number = 0): CenteredInterval
```

**See Also:** [`interval`](../i/interval.md) · [`intervalIntersection`](../i/intervalIntersection.md) · [`intervalMemberQ`](../i/intervalMemberQ.md) · [`intervalUnion`](../i/intervalUnion.md) · [`isCenteredInterval`](../i/isCenteredInterval.md) · [`isInterval`](../i/isInterval.md)
<!-- END GENERATED -->

Center-radius closed interval (Wolfram `CenteredInterval`).

## Details

- `centeredInterval(center, radius)` builds the closed interval `[center - radius, center + radius]`; the accessors `center` and `radius` read the two parts back, and `isCenteredInterval(value)` checks the type.
- The radius rounds up to the least value that still contains the endpoint, so an exact real bound stays rigorous; a zero radius keeps a point interval exact.

## Examples

### Basic Examples

```ts
const c = centeredInterval(1, 0.5);
c.center; // => 1
c.radius; // => 0.5
isCenteredInterval(c); // => true
isCenteredInterval(interval(0, 1)); // => false
```

## See Also

[`interval`](../i/interval.md) builds a bound pair with outward rounding, and [`intervalIntersection`](../i/intervalIntersection.md), [`intervalUnion`](../i/intervalUnion.md), [`intervalMemberQ`](../i/intervalMemberQ.md) operate on both forms.
