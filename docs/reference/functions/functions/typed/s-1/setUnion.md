# setUnion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setUnion(...args: unknown[]): unknown[] | OutputMatrix
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md)
<!-- END GENERATED -->

Multiset union: maximum of the two multiplicities per value.

## Details

- `a`, `b` — Two arrays.

## Examples

### Basic Examples

```ts
setUnion([1, 2], [2, 3]); // => [1, 2, 3]
```

## See Also

[[`union`](../u-v/union.md)](../u-v/union.md).
