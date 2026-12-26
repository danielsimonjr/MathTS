# karyTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/counting-structures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/counting-structures.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
karyTree(n: number, k = 2): KaryTreeResult
```

**See Also:** [`bellY`](../a-b/bellY.md) · [`cycleIndexPolynomial`](../c-e/cycleIndexPolynomial.md) · [`deBruijnSequence`](../c-e/deBruijnSequence.md) · [`finiteAbelianGroupCount`](../f-g/finiteAbelianGroupCount.md) · [`finiteGroupCount`](../f-g/finiteGroupCount.md) · [`groupings`](../f-g/groupings.md)
<!-- END GENERATED -->

Construct a complete k-ary tree on numbered vertices.

## Details

- `karyTree(n, k)` returns the complete `k`-ary tree on vertices `0..n-1`; vertex 0 is the root and the parent of `v` is `floor((v-1)/k)`.
- The result includes `vertices`, `edges`, `adjacencyList`, `leaves`, `height`, and `parent`/`children` accessors.
- `n` is at most 1,000,000 and `k` must be a positive integer; an empty tree has `root = null` and height -1.

## Examples

### Basic Examples

```ts
karyTree(7, 2).edges; // => [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]
karyTree(7, 2).leaves; // => [3, 4, 5, 6]
```

### Scope

```ts
karyTree(7, 2).height; // => 2
karyTree(0, 2).root; // => null
```

### Properties and Relations

```ts
karyTree(7, 2).children(1); // => [3, 4]
```

## See Also

[`groupings`](../f-g/groupings.md) for tree shapes over a list and [`clusteringTree`](../c-e/clusteringTree.md) for data-driven hierarchies.
