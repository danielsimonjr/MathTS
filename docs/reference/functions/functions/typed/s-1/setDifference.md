# setDifference

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setDifference(...args: unknown[]): unknown[] | OutputMatrix
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md) · [`setMultiplicity`](setMultiplicity.md)
<!-- END GENERATED -->

Multiset difference of the multiplicities (a minus b).

## Details

- `a`, `b` — Two arrays; the result keeps `max(0, count_a - count_b)` of each value.

## Examples

### Basic Examples

```ts
setDifference([1, 2], [2, 3]); // => [1]
```

## See Also

[`setSymDifference`](setSymDifference.md).
