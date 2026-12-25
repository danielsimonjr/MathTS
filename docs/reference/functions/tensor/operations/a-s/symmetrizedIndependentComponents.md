# symmetrizedIndependentComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
symmetrizedIndependentComponents(dims: ReadonlyArray<number>, sym: TensorSymmetrySpec): number[][]
```

**See Also:** [`antihermitian`](antihermitian.md) · [`antisymmetric`](antisymmetric.md) · [`hermitian`](hermitian.md) · [`symmetric`](symmetric.md) · [`symmetrizedArrayRules`](symmetrizedArrayRules.md) · [`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) · [`symmetrizedReplacePart`](symmetrizedReplacePart.md) · [`tensorSymmetry`](../t-z/tensorSymmetry.md)
<!-- END GENERATED -->

Return the independent canonical positions of a symmetric tensor shape.

## Details

- `tensor.symmetrizedIndependentComponents(dims, sym)` walks the `dims` shape and returns the lexicographically sorted list of independent component positions under the symmetry `sym` (Wolfram `SymmetrizedIndependentComponents[dims, sym]`), each position one orbit representative.
- A position whose orbit vanishes identically — every antisymmetric pair on the diagonal, or any position under a `ZeroSymmetric` descriptor — is dropped, and the count of positions is the number of free components of the shape.
- Slot indices are 0-based and `dims` must hold non-negative integers.

## Examples

### Basic Examples

```ts
tensor.symmetrizedIndependentComponents([2, 2], tensor.antisymmetric([0, 1])); // => [[0, 1]]
tensor.symmetrizedIndependentComponents([2, 2], tensor.symmetric([0, 1])); // => [[0, 0], [0, 1], [1, 1]]
tensor.symmetrizedIndependentComponents([3, 3, 3], tensor.antisymmetric([0, 1, 2])).length; // => 1
```

## See Also

[`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) expands one position to its orbit, and [`symmetrizedArrayRules`](symmetrizedArrayRules.md) pairs the positions with values.
