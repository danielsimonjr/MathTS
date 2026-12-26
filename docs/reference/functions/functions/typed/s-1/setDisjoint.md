# setDisjoint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setDisjoint(a: SetCollection, b: SetCollection): boolean
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md) · [`setMultiplicity`](setMultiplicity.md)
<!-- END GENERATED -->

Whether two multisets share no element.

## Details

- A single shared value makes the test false regardless of multiplicity. The empty multiset is disjoint from every multiset.

## Examples

### Basic Examples

```ts
setDisjoint([1, 2], [3]); // => true
setDisjoint([1, 2], [2, 3]); // => false
```

### Scope

```ts
setDisjoint([], [1, 1]); // => true
```

## See Also

[`setIntersect`](setIntersect.md).
