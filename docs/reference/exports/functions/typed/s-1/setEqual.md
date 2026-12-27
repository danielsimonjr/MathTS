# setEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setEqual(a: SetCollection, b: SetCollection): boolean
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md) · [`setMultiplicity`](setMultiplicity.md)
<!-- END GENERATED -->

Whether two multisets have equal length and mutual inclusion.

## Details

- The order of entries does not matter, but each value must occur the same number of times in both inputs. Equal lengths alone are insufficient.

## Examples

### Basic Examples

```ts
setEqual([1, 2, 2], [2, 1, 2]); // => true
setEqual([1, 2], [1, 2, 2]); // => false
```

### Scope

```ts
setEqual([1, 1, 2], [1, 2, 2]); // => false
```

## See Also

[`setIsSubset`](setIsSubset.md).
