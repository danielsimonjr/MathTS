# setDistinct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setDistinct(...args: unknown[]): unknown[] | OutputMatrix
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md) · [`setMultiplicity`](setMultiplicity.md)
<!-- END GENERATED -->

Distinct elements of the multiset, one copy each.

## Details

- The result contains one copy of each value in natural order. Repeated values need not be adjacent in the input.

## Examples

### Basic Examples

```ts
setDistinct([1, 2, 2]); // => [1, 2]
```

### Scope

```ts
setDistinct([3, 3, 1, 4, 1]); // => [1, 3, 4]
```

## See Also

[`setPowerset`](setPowerset.md).
