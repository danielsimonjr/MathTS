# setIsSubset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setIsSubset(...args: unknown[]): boolean
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSuperset`](setIsSuperset.md) · [`setMultiplicity`](setMultiplicity.md)
<!-- END GENERATED -->

Whether the multiplicities of `a` fit inside `b`.

## Details

- Every occurrence in the first multiset needs a matching occurrence in the second. A single matching value cannot cover two copies.

## Examples

### Basic Examples

```ts
setIsSubset([1], [1, 2]); // => true
```

### Scope

```ts
setIsSubset([2, 2], [1, 2]); // => false
```

## See Also

[`setIsSuperset`](setIsSuperset.md) flips the operands.
