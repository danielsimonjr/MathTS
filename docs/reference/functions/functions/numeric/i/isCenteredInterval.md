# isCenteredInterval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/interval.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/interval.ts)

**Surfaces:** functions export

**Usage**

```ts
isCenteredInterval(value: unknown): value is CenteredInterval
```

**See Also:** [`centeredInterval`](../c-1/centeredInterval.md) · [`interval`](interval.md) · [`intervalIntersection`](intervalIntersection.md) · [`intervalMemberQ`](intervalMemberQ.md) · [`intervalUnion`](intervalUnion.md) · [`isInterval`](isInterval.md)
<!-- END GENERATED -->

Type check for the center-radius interval.

## Details

- `isCenteredInterval(value)` reports whether `value` was built by `centeredInterval` — the check reads the internal tag, so plain `{ center, radius }` objects fail it.

## Examples

### Basic Examples

```ts
isCenteredInterval(centeredInterval(1, 0.5)); // => true
isCenteredInterval(interval(0, 1)); // => false
```

## See Also

[`centeredInterval`](../c-1/centeredInterval.md) builds the values, and [`isInterval`](isInterval.md) checks the bound-pair form.
