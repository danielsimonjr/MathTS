# tensorSymmetry

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/symmetry-spec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/symmetry-spec.ts)

**Surfaces:** package root

**Usage**

```ts
tensorSymmetry(input: Tensor | { readonly symmetry?: TensorSymmetrySpec; readonly kind?: string; }, opts?: TensorSymmetryOptions): TensorSymmetrySpec
```

**See Also:** [`antihermitian`](../a-s/antihermitian.md) · [`antisymmetric`](../a-s/antisymmetric.md) · [`hermitian`](../a-s/hermitian.md) · [`symmetric`](../a-s/symmetric.md) · [`symmetrizedArrayRules`](../a-s/symmetrizedArrayRules.md) · [`symmetrizedDependentComponents`](../a-s/symmetrizedDependentComponents.md) · [`symmetrizedIndependentComponents`](../a-s/symmetrizedIndependentComponents.md) · [`symmetrizedReplacePart`](../a-s/symmetrizedReplacePart.md)
<!-- END GENERATED -->

Detect the slot symmetry of a tensor.

## Details

- `tensor.tensorSymmetry(input, opts?)` pairs every equal-dimension axis pair of the `Tensor` and reports the symmetry the components carry, matching Wolfram `TensorSymmetry`.
- The result is a `ZeroSymmetric` descriptor when all components vanish within `opts.tolerance` (default `1e-12` on floats, exact on integers and booleans), a single `Symmetric`/`Antisymmetric`/`Hermitian`/`Antihermitian` descriptor when one maximal slot group describes the tensor, an array of descriptors and generators for composite symmetries, and `[]` when only trivial symmetries hold.
- A rank-4 input adds the block pair-exchange generator `[2, 3, 0, 1]` (the Riemann pair exchange) when no four-slot descriptor already covers it, and a symbolic `TensorExpr` input returns its declared symmetry.

## Examples

### Basic Examples

```ts
const s = tensor.tensorSymmetry(
  tensor.Tensor.fromArray([
    [1, 2],
    [2, 3],
  ])
);
s.kind; // => 'Symmetric'
const anti = tensor.tensorSymmetry(
  tensor.Tensor.fromArray([
    [0, 1],
    [-1, 0],
  ])
);
anti.kind; // => "Antisymmetric"
const plain = tensor.tensorSymmetry(
  tensor.Tensor.fromArray([
    [1, 2],
    [3, 4],
  ])
);
plain; // => []
const z = tensor.tensorSymmetry(
  tensor.Tensor.fromArray([
    [0, 0],
    [0, 0],
  ])
);
z.kind; // => "ZeroSymmetric"
```

## See Also

[`symmetrizedArrayRules`](../a-s/symmetrizedArrayRules.md) reads the canonical components under the detected symmetry, and [`tensorSymbol`](tensorSymbol.md) declares the same symmetry symbolically.
