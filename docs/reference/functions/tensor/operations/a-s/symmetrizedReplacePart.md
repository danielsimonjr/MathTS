# symmetrizedReplacePart

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
symmetrizedReplacePart(tensor: Tensor, rules: SymmetrizedReplaceRule | ReadonlyArray<SymmetrizedReplaceRule>, sym?: TensorSymmetrySpec): Tensor
```

**See Also:** [`antihermitian`](antihermitian.md) · [`antisymmetric`](antisymmetric.md) · [`hermitian`](hermitian.md) · [`symmetric`](symmetric.md) · [`symmetrizedArrayRules`](symmetrizedArrayRules.md) · [`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) · [`symmetrizedIndependentComponents`](symmetrizedIndependentComponents.md) · [`tensorSymmetry`](../t-z/tensorSymmetry.md)
<!-- END GENERATED -->

Write component values and propagate them across the symmetry orbit.

## Details

- `tensor.symmetrizedReplacePart(tensor, rules, sym?)` clones `tensor` and assigns every replacement `{ index, value }` at `index` and, automatically, at every dependent component of its orbit under the symmetry `sym`, each with the orbit's sign and conjugation (Wolfram `SymmetrizedReplacePart`).
- Without `sym` the rule uses `tensorSymmetry(tensor)`; negative indices wrap, out-of-range indices throw `RangeError`, and the rules argument is one rule or an array of rules.
- A non-zero value assigned to a zero orbit — a diagonal of an antisymmetric tensor — throws, as does a non-real diagonal value under `Hermitian` and a non-zero real part under `Antihermitian`.

## Examples

### Basic Examples

```ts
const z = tensor.Tensor.fromArray([
  [0, 0],
  [0, 0],
]);
const r = tensor.symmetrizedReplacePart(
  z,
  { index: [0, 1], value: 1 },
  tensor.antisymmetric([0, 1])
);
Array.from(r.data); // => [0, 1, -1, 0]
const s = tensor.symmetrizedReplacePart(
  tensor.Tensor.fromArray([
    [1, 2],
    [3, 4],
  ]),
  [{ index: [0, 0], value: 9 }],
  tensor.symmetric([0, 1])
);
Array.from(s.data); // => [9, 2, 3, 4]
```

## See Also

[`symmetrizedDependentComponents`](symmetrizedDependentComponents.md) shows the orbit the rule propagates through, and [`symmetrizedArrayRules`](symmetrizedArrayRules.md) reads the canonical rules back out.
