# antisymmetric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
antisymmetric(slots: ReadonlyArray<number>): Antisymmetric
```

**See Also:** [`antihermitian`](antihermitian.md) · [`hermitian`](hermitian.md) · [`symmetric`](symmetric.md) · [`symmetrizedArrayRules`](symmetrizedArrayRules.md) · [`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) · [`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) · [`symmetrizedReplacePart`](symmetrizedReplacePart.md) · [`tensorSymmetry`](../t-z/tensorSymmetry.md)
<!-- END GENERATED -->

Build an antisymmetric slot-symmetry descriptor for a rank-`r` tensor.

## Details

- `tensor.antisymmetric(slots)` returns an `Antisymmetric` descriptor declaring every component pair of the 0-based `slots` changes sign under a swap (Wolfram `Antisymmetric[slots]`).
- Slot validation rejects duplicates and negative or non-integer slots with `RangeError`; an empty list throws because a symmetry needs one slot pair.
- The descriptor feeds `tensorSymbol`, `symmetrizedIndependentComponents`, `symmetrizedDependentComponents`, `symmetrizedArrayRules` and `symmetrizedReplacePart`.

## Examples

### Basic Examples

```ts
const s = tensor.antisymmetric([0, 2]);
s.kind; // => 'Antisymmetric'
s.slots; // => [0, 2]
```

## See Also

[`symmetric`](symmetric.md) is the sign-free counterpart, and [`leviCivitaTensor`](leviCivitaTensor.md) builds the totally antisymmetric example tensor.
