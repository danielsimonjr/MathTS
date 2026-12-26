# weightedMutation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
weightedMutation(weights: Readonly<Record<MutationWeightKey, number>> = DEFAULT_MUTATION_WEIGHTS): ScalarMutationOperator
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](../g-n/identityMutation.md) · [`insertNode`](../g-n/insertNode.md) · [`mutateConstant`](../g-n/mutateConstant.md) · [`mutateFeature`](../g-n/mutateFeature.md) · [`mutateOperator`](../g-n/mutateOperator.md)
<!-- END GENERATED -->

Builds one mutation operator that draws from the tree-edit operators by weight.

## Details

- Takes a `Record<MutationWeightKey, number>` (default `DEFAULT_MUTATION_WEIGHTS`) and returns a `ScalarMutationOperator` that draws one key by weight, then applies the matching operator; the draw order is fixed by the `MUTATION_DRAW_ORDER` list.
- `MutationWeightKey` covers eleven operators: `rotateTree`, `addNode`, `deleteNode`, `mutateOperator`, `identity` (`identityMutation`), `swapOperands`, `mutateFeature`, `mutateConstant`, `insertNode`, `simplifyConstants` and `randomizeTree`.
- A zero total weight makes every call return `null`; the default weights all sum to a positive total, and a non-finite or negative entry throws.
- The search uses one `weightedMutation(weights)` per island generation, drawn in the same order every run for reproducibility.

## Examples

### Basic Examples

```ts
const g = {
  variables: ['x'],
  parameters: [],
  literals: [1, 2],
  binary: ['+', '*'],
  unary: ['sin'],
  maxSize: 12,
};
const ctx = { grammar: g, perturbationFactor: 0.05, temperature: 1 };
const mutate = weightedMutation();
scalarToEquationString(mutate(createScalarBuilder().symbol('x'), createSeededRng(3), ctx)); // => 'sin(x)'
```

### Properties and Relations

```ts
Object.keys(DEFAULT_MUTATION_WEIGHTS).length; // => 11
DEFAULT_MUTATION_WEIGHTS.rotateTree; // => 4.26
DEFAULT_MUTATION_WEIGHTS.randomizeTree; // => 0.000502
```

## See Also

[`rotateTree`](../p-s/rotateTree.md), [`addNode`](../a-f/addNode.md), [`identityMutation`](../g-n/identityMutation.md), and [`builtInMutation`](../a-f/builtInMutation.md) for a single named operator.
