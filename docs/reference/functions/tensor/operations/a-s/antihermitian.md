# antihermitian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
antihermitian(slots: ReadonlyArray<number>): Antihermitian
```

**See Also:** [`antisymmetric`](antisymmetric.md) · [`hermitian`](hermitian.md) · [`symmetric`](symmetric.md) · [`symmetrizedArrayRules`](symmetrizedArrayRules.md) · [`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) · [`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) · [`symmetrizedReplacePart`](symmetrizedReplacePart.md) · [`tensorSymmetry`](../t-z/tensorSymmetry.md)
<!-- END GENERATED -->

Build an antihermitian slot-symmetry descriptor for a rank-`r` tensor.

## Details

- `tensor.antihermitian(slots)` returns an `Antihermitian` descriptor declaring `T[...i, j, ...] = -conj(T[...j, i, ...])` for every swapped pair of the 0-based `slots` (Wolfram `Antihermitian[slots]`).
- The descriptor is an input to `tensorSymmetry` consumers (`tensorSymbol`, `symmetrizedIndependentComponents`, `symmetrizedReplacePart`), not to concrete `Tensor` math.
- Slot validation rejects duplicates and negative or non-integer slots with `RangeError`; an empty list throws because a symmetry needs one slot pair.

## Examples

### Basic Examples

```ts
const s = tensor.antihermitian([0, 1]);
s.kind; // => 'Antihermitian'
s.slots; // => [0, 1]
```

## See Also

[`hermitian`](hermitian.md) is the conjugate-symmetric counterpart, and [`symmetrizedArrayRules`](symmetrizedArrayRules.md) derives the canonical components under the descriptor.
