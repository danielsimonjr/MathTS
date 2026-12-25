# setIsSuperset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setIsSuperset(a: SetCollection, b: SetCollection): boolean
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setMultiplicity`](setMultiplicity.md)
<!-- END GENERATED -->

Whether `a` contains every multiplicity of `b`.

## Details

- `a`, `b` — Two arrays; the flip of `setIsSubset(b, a)`.

## Examples

### Basic Examples

```ts
setIsSuperset([1, 2], [1]); // => true
```

## See Also

[`setIsSubset`](setIsSubset.md).
