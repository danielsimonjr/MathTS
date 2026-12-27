# setIntersect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setIntersect(...args: unknown[]): unknown[] | OutputMatrix
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md) · [`setMultiplicity`](setMultiplicity.md)
<!-- END GENERATED -->

Multiset intersection: minimum multiplicity per value.

## Details

- Each matching pair contributes one copy to the result. For example, two copies in one input and three in the other produce two copies.

## Examples

### Basic Examples

```ts
setIntersect([1, 2], [2, 3]); // => [2]
```

### Scope

```ts
setIntersect([1, 1], [1, 1, 1]); // => [1, 1]
```

## See Also

[`union`](../u-v/union.md).
