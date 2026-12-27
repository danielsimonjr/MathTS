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

- Each occurrence in the first multiset pairs with every occurrence in the second. Equal inputs at different positions can produce repeated pairs.

## Examples

### Basic Examples

```ts
setCartesian([1, 2], [3, 4]); // => [[1, 3], [1, 4], [2, 3], [2, 4]]
```

### Scope

```ts
setCartesian([1, 1], [2]); // => [[1, 2], [1, 2]]
```

## See Also

[`setPowerset`](setPowerset.md).
