# hermitian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
hermitian(slots: ReadonlyArray<number>): Hermitian
```

**See Also:** [`antihermitian`](antihermitian.md) · [`antisymmetric`](antisymmetric.md) · [`symmetric`](symmetric.md) · [`symmetrizedArrayRules`](symmetrizedArrayRules.md) · [`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) · [`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) · [`symmetrizedReplacePart`](symmetrizedReplacePart.md) · [`tensorSymmetry`](../t-z/tensorSymmetry.md)
<!-- END GENERATED -->

Build a hermitian slot-symmetry descriptor for a rank-`r` tensor.

## Details

- `tensor.hermitian(slots)` returns a `Hermitian` descriptor declaring `T[...i, j, ...] = conj(T[...j, i, ...])` for every swapped pair of the 0-based `slots` (Wolfram `Hermitian[slots]`); diagonal components must be real.
- Slot validation rejects duplicates and negative or non-integer slots with `RangeError`; an empty list throws because a symmetry needs one slot pair.
- The descriptor feeds `tensorSymbol`, `symmetrizedIndependentComponents`, `symmetrizedDependentComponents`, `symmetrizedArrayRules` and `symmetrizedReplacePart`, which enforce the reality rule on swaps.

## Examples

### Basic Examples

```ts
const s = tensor.hermitian([0, 1]);
s.kind; // => 'Hermitian'
s.slots; // => [0, 1]
```

## See Also

[`antihermitian`](antihermitian.md) flips the sign, and [`symmetrizedReplacePart`](symmetrizedReplacePart.md) rejects a non-real diagonal under this descriptor.
