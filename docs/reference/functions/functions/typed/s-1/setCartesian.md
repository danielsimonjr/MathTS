# setCartesian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setCartesian(...args: unknown[]): unknown[] | OutputMatrix
```

**See Also:** [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md) · [`setMultiplicity`](setMultiplicity.md)
<!-- END GENERATED -->

Cartesian product of two multisets as pairs.

## Details

- `a`, `b` — Two arrays; each pair lists one from `a` and one from `b`.

## Examples

### Basic Examples

```ts
setCartesian([1, 2], [3, 4]); // => [[1, 3], [1, 4], [2, 3], [2, 4]]
```

## See Also

[`setPowerset`](setPowerset.md).
