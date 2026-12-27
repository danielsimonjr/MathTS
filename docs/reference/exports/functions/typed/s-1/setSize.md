# setSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setSize(...args: unknown[]): number
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md)
<!-- END GENERATED -->

Element count of the multiset.

## Details

- Nested arrays are flattened before counting. By default each occurrence counts separately. Pass `true` as the second argument to count distinct values only.

## Examples

### Basic Examples

```ts
setSize([1, 2, 2]); // => 3
```

### Options

```ts
setSize([1, 2, 2], true); // => 2
```

## See Also

[`numunique`](../n-2/numunique.md) counts distinct values.
