# isInterval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/interval.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/interval.ts)

**Surfaces:** functions export

**Usage**

```ts
isInterval(value: unknown): value is Interval
```

**See Also:** [`centeredInterval`](../c-1/centeredInterval.md) · [`interval`](interval.md) · [`intervalIntersection`](intervalIntersection.md) · [`intervalMemberQ`](intervalMemberQ.md) · [`intervalUnion`](intervalUnion.md) · [`isCenteredInterval`](isCenteredInterval.md)
<!-- END GENERATED -->

Type check for the outward-rounded interval.

## Details

- `isInterval(value)` reports whether `value` was built by `interval`; plain `{ lo, hi }` objects fail the check, which reads the internal tag.

## Examples

### Basic Examples

```ts
isInterval(interval(0, 1)); // => true
isInterval(centeredInterval(0.5, 0.5)); // => false
```

## See Also

[`interval`](interval.md) builds the values, and [`centeredInterval`](../c-1/centeredInterval.md) is the other form.
