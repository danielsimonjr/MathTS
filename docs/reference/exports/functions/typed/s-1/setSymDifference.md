# setSymDifference

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setSymDifference(...args: unknown[]): unknown[] | OutputMatrix
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md)
<!-- END GENERATED -->

Multiset symmetric difference of two arrays.

## Details

- Matching occurrences cancel in pairs. Each value appears as many times as the absolute difference between its two occurrence counts.

## Examples

### Basic Examples

```ts
setSymDifference([1, 2], [2, 3]); // => [1, 3]
```

### Scope

```ts
setSymDifference([1, 1, 1, 2], [1, 2, 2]); // => [1, 1, 2]
```

## See Also

[`setDifference`](setDifference.md).
