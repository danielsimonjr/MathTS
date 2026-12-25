# symmetrizedArrayRules

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
symmetrizedArrayRules(tensor: Tensor, sym?: TensorSymmetrySpec, opts?: TensorSymmetryOptions): SymmetrizedArrayRule[]
```

**See Also:** [`antihermitian`](antihermitian.md) · [`antisymmetric`](antisymmetric.md) · [`hermitian`](hermitian.md) · [`symmetric`](symmetric.md) · [`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) · [`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) · [`symmetrizedReplacePart`](symmetrizedReplacePart.md) · [`tensorSymmetry`](../t-z/tensorSymmetry.md)
<!-- END GENERATED -->

Return the minimal canonical component rules of a symmetric tensor.

## Details

- `tensor.symmetrizedArrayRules(tensor, sym?, opts?)` enumerates the independent component positions of `tensor` under the symmetry `sym` and keeps the positions whose value is non-zero, returning `{ index, value }` rules (Wolfram `SymmetrizedArrayRules`).
- Without `sym` the rule uses `tensorSymmetry(tensor)`, the symmetry detected in the tensor itself; `opts.tolerance` overrides the default `1e-12` float tolerance (exact for integers and booleans).
- A `ZeroSymmetric` tensor yields no rules, and a position forced to zero by the symmetry (for example a diagonal of an antisymmetric tensor) is dropped.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [0, 1],
  [-1, 0],
]);
tensor.symmetrizedArrayRules(t); // => [{ index: [0, 1], value: 1 }]
const rules = tensor.symmetrizedArrayRules(t, tensor.antisymmetric([0, 1]));
rules.length; // => 1
rules[0].index; // => [0, 1]
rules[0].value; // => 1
```

## See Also

[`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) lists the positions without values, and [`symmetrizedReplacePart`](symmetrizedReplacePart.md) writes rules back into a tensor.
