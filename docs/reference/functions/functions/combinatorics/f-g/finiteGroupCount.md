# finiteGroupCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/counting-structures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/counting-structures.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
finiteGroupCount(n: number | bigint): bigint
```

**See Also:** [`bellY`](../a-b/bellY.md) · [`cycleIndexPolynomial`](../c-e/cycleIndexPolynomial.md) · [`deBruijnSequence`](../c-e/deBruijnSequence.md) · [`finiteAbelianGroupCount`](finiteAbelianGroupCount.md) · [`groupings`](groupings.md) · [`karyTree`](../h-m/karyTree.md)
<!-- END GENERATED -->

Count non-isomorphic finite groups of a given order.

## Details

- `finiteGroupCount(n)` returns the exact number of groups of order `n` as a bigint.
- It uses a verified table through order 93 plus the special orders 128, 256, and 512, and classification formulas for prime powers, squarefree orders, and `p^2 q`.
- Unsupported large composite orders throw `RangeError`.

## Examples

### Basic Examples

```ts
finiteGroupCount(8); // => 5n
finiteGroupCount(12); // => 5n
```

### Scope

```ts
finiteGroupCount(1); // => 1n
finiteGroupCount(48); // => 52n
```

### Properties and Relations

```ts
finiteGroupCount(512); // => 10494213n
```

## See Also

[`finiteAbelianGroupCount`](finiteAbelianGroupCount.md) for the abelian-only count and [`groupOrder`](groupOrder.md) for the order of a constructed group.
