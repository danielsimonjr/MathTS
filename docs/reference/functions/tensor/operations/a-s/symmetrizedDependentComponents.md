# symmetrizedDependentComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
symmetrizedDependentComponents(pos: ReadonlyArray<number>, sym: TensorSymmetrySpec, dims?: ReadonlyArray<number>): SymmetrizedDependentComponent[]
```

**See Also:** [`antihermitian`](antihermitian.md) · [`antisymmetric`](antisymmetric.md) · [`hermitian`](hermitian.md) · [`symmetric`](symmetric.md) · [`symmetrizedArrayRules`](symmetrizedArrayRules.md) · [`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) · [`symmetrizedReplacePart`](symmetrizedReplacePart.md) · [`tensorSymmetry`](../t-z/tensorSymmetry.md)
<!-- END GENERATED -->

Return every component of the symmetry orbit of one position.

## Details

- `tensor.symmetrizedDependentComponents(pos, sym, dims?)` applies the generators of `sym` to the multi-index `pos` and lists each reachable component with its relationship to the reference: `{ index, sign, conjugate }` (Wolfram `SymmetrizedDependentComponents`).
- `sign` is `+1` or `-1` and `conjugate` marks a complex-conjugated relation, so a dependent entry reads `T[index] = sign · (conj?) T[pos]`.
- `dims` (optional) checks the rank and bounds of `pos` and the dimension compatibility of the symmetry; when `pos` is identically zero under `sym` the result is `[]`.
- Slot indices are 0-based: Wolfram `{1, 2}` is `[0, 1]` here.

## Examples

### Basic Examples

```ts
const deps = tensor.symmetrizedDependentComponents([0, 1], tensor.antisymmetric([0, 1]));
deps.length; // => 2
deps[0].index; // => [0, 1]
deps[0].sign; // => 1
deps[1].index; // => [1, 0]
deps[1].sign; // => -1
tensor.symmetrizedDependentComponents([0, 0], tensor.antisymmetric([0, 1])); // => []
```

## See Also

[`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) lists the orbit representatives instead of one orbit, and [`symmetrizedReplacePart`](symmetrizedReplacePart.md) propagates one rule across the whole orbit.
