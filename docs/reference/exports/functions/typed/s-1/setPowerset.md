# setPowerset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/set.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
setPowerset(...args: unknown[]): unknown[][]
```

**See Also:** [`setCartesian`](setCartesian.md) · [`setDifference`](setDifference.md) · [`setDisjoint`](setDisjoint.md) · [`setDistinct`](setDistinct.md) · [`setEqual`](setEqual.md) · [`setIntersect`](setIntersect.md) · [`setIsSubset`](setIsSubset.md) · [`setIsSuperset`](setIsSuperset.md)
<!-- END GENERATED -->

Enumerate subsets of the input positions, ordered by size.

## Details

- The function flattens and sorts the input before choosing subsets. Equal entries occupy separate positions, so identical subsets can occur more than once.
- For small nonempty inputs of length `n`, the output contains `2ⁿ` arrays. Use small inputs because storage grows exponentially and the implementation uses a 32-bit bit mask.
- Empty input returns an empty array.

## Examples

### Basic Examples

```ts
setPowerset([1, 2]); // => [[], [1], [2], [1, 2]]
```

### Possible Issues

Remove repeated entries before enumeration to get distinct subsets.

```ts
setPowerset([1, 1]); // => [[], [1], [1], [1, 1]]
setPowerset(setDistinct([1, 1])); // => [[], [1]]
setPowerset([]); // => []
```

## See Also

[`setDistinct`](setDistinct.md).
