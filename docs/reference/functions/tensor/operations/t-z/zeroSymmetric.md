# zeroSymmetric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
zeroSymmetric(slots?: ReadonlyArray<number>): ZeroSymmetric
```

**See Also:** [`antihermitian`](../a-s/antihermitian.md) · [`antisymmetric`](../a-s/antisymmetric.md) · [`hermitian`](../a-s/hermitian.md) · [`symmetric`](../a-s/symmetric.md) · [`symmetrizedArrayRules`](../a-s/symmetrizedArrayRules.md) · [`symmetrizedDependentComponents`](../a-s/symmetrizedDependentComponents.md) · [`symmetrizedIndependentComponents`](../a-s/symmetrizedIndependentComponents.md) · [`symmetrizedReplacePart`](../a-s/symmetrizedReplacePart.md)
<!-- END GENERATED -->

Build the zero-symmetry descriptor declaring a tensor identically zero.

## Details

- `tensor.zeroSymmetric(slots?)` returns a `ZeroSymmetric` descriptor (Wolfram `ZeroSymmetric[slots]`); the slot list defaults to `[]` and stays optional, because the descriptor says every component vanishes.
- Under this descriptor `symmetrizedIndependentComponents` returns no positions and `symmetrizedDependentComponents` returns no components, and `symmetrizedReplacePart` rejects any non-zero assignment.
- `tensorSymmetry` returns a `ZeroSymmetric` descriptor for a tensor whose components all vanish within the tolerance.

## Examples

### Basic Examples

```ts
const z = tensor.zeroSymmetric();
z.kind; // => 'ZeroSymmetric'
z.slots; // => []
tensor.symmetrizedIndependentComponents([2, 2], z); // => []
```

## See Also

[`tensorSymmetry`](tensorSymmetry.md) detects this descriptor on an all-zero tensor, and [`symmetrizedReplacePart`](../a-s/symmetrizedReplacePart.md) enforces the zero rule on writes.
