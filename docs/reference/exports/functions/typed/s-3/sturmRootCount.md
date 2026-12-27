# sturmRootCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/real-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/real-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
sturmRootCount(coeffs: Coefficients, a: number, b: number): number
```

**See Also:** [`descartesSignChanges`](../d-1/descartesSignChanges.md) · [`isolateRealRoots`](../i-2/isolateRealRoots.md) · [`realRoots`](../r-1/realRoots.md) · [`sturmSequence`](sturmSequence.md)
<!-- END GENERATED -->

Number of distinct real roots in an interval by Sturm sign variations.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Ascending coefficient array.
- `a`, `b` — Interval bounds; the count is exact.

## Examples

### Basic Examples

```ts
sturmRootCount([-1, 0, 1], -2, 2); // => 2
```

## See Also

[`descartesSignChanges`](../d-1/descartesSignChanges.md) bounds the positive roots.
