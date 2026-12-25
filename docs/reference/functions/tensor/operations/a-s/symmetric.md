# symmetric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
symmetric(slots: ReadonlyArray<number>): Symmetric
```

**See Also:** [`antihermitian`](antihermitian.md) · [`antisymmetric`](antisymmetric.md) · [`hermitian`](hermitian.md) · [`symmetrizedArrayRules`](symmetrizedArrayRules.md) · [`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) · [`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) · [`symmetrizedReplacePart`](symmetrizedReplacePart.md) · [`tensorSymmetry`](../t-z/tensorSymmetry.md)
<!-- END GENERATED -->

Build a symmetric slot-symmetry descriptor for a rank-`r` tensor.

## Details

- `tensor.symmetric(slots)` returns a `Symmetric` descriptor declaring every component of the 0-based `slots` invariant under any swap inside the group (Wolfram `Symmetric[slots]`).
- Slot validation rejects duplicates and negative or non-integer slots with `RangeError`; an empty list throws because a symmetry needs one slot pair.
- The descriptor feeds `tensorSymbol`, `symmetrizedIndependentComponents`, `symmetrizedDependentComponents`, `symmetrizedArrayRules` and `symmetrizedReplacePart`.
- `tensorSymmetry` returns `Symmetric` descriptors when it detects this symmetry in a concrete `Tensor`.

## Examples

### Basic Examples

```ts
const s = tensor.symmetric([0, 1]);
s.kind; // => 'Symmetric'
s.slots; // => [0, 1]
```

## See Also

[`antisymmetric`](antisymmetric.md) flips the sign on each swap, and [`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) counts the free components under the descriptor.
