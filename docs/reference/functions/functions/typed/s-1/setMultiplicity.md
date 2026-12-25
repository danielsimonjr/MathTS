# setMultiplicity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setMultiplicity(...args: unknown[]): number
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md)
<!-- END GENERATED -->

How many times a value appears in a multiset.

## Details

- [`value`](../../../core/types/t-v/value.md) — Value counted.
- `multiset` — Array input.

## Examples

### Basic Examples

```ts
setMultiplicity(2, [1, 2, 2, 4]); // => 2
setMultiplicity(5, [1, 2, 2, 4]); // => 0
```

## See Also

[`setSize`](setSize.md) counts all elements.
