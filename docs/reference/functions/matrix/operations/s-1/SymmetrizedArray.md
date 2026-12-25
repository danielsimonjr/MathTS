# SymmetrizedArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symmetrized-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symmetrized-array.ts)

**Surfaces:** functions export

**Usage**

```ts
SymmetrizedArray(rules: readonly SymmetrizedRule[], dims: readonly number[], symmetry?: ArraySymmetry): SymmetrizedArrayObject
```

**See Also:** [`Symmetrize`](Symmetrize.md) · [`TensorWedge`](../t-u/TensorWedge.md)
<!-- END GENERATED -->

Build a symmetric or structured array from symmetry rules.

## Details

- `SymmetrizedArray(rules, dims, symmetry?)` builds the array from `{ index, value }` rules, replicating each value across the orbit of its index group (with signs for antisymmetry and conjugation for Hermitian classes), and throws when two rules or a symmetry constraint disagree.
- The return is a `SymmetrizedArray` object carrying the dims, the symmetry, and the reduced rules.

## Options

- `symmetry` — the `ArraySymmetry` specification (default `'Symmetric'`).

## Examples

### Basic Examples

```ts
const a = SymmetrizedArray([{ index: [0, 1], value: 4 }], [2, 2]);
a.rules; // => [{ index: [0, 1], value: 4 }]
```

## See Also

[`Symmetrize`](Symmetrize.md) projects an existing array, and [`Indexed`](../g-i/Indexed.md) reads its entries.
