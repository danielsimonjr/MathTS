# addNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
addNode(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`crossoverSubtrees`](crossoverSubtrees.md) · [`deleteNode`](deleteNode.md) · [`identityMutation`](../g-n/identityMutation.md) · [`insertNode`](../g-n/insertNode.md) · [`mutateConstant`](../g-n/mutateConstant.md) · [`mutateFeature`](../g-n/mutateFeature.md) · [`mutateOperator`](../g-n/mutateOperator.md) · [`randomizeTree`](../p-s/randomizeTree.md)
<!-- END GENERATED -->

Mutation operator that wraps one existing subtree in a new operator or unary call.

## Details

- Draws one node of the tree and replaces it with an operator over it and new leaves, or — with probability `0.5` when the grammar has unary functions — with a unary call over it.
- Returns `null` when the grammar offers no operator at all (an operator-less grammar cannot wrap anything); the multi-argument operators qualify, so `'+'` alone is enough.
- Draw weight `2.47`, the second-highest in `DEFAULT_MUTATION_WEIGHTS` after `rotateTree`.
- The result grows the tree by one operator and its new leaves; the fitter refits parameters afterwards.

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
const out = addNode(createScalarBuilder().symbol('x'), createSeededRng(3), ctx);
scalarToEquationString(out); // => 'sin(x)'
```

### Properties and Relations

```ts
const g = { variables: ['x'], parameters: [], literals: [1], binary: [], unary: [], maxSize: 12 };
const ctx = { grammar: g, perturbationFactor: 0.05, temperature: 1 };
addNode(createScalarBuilder().symbol('x'), createSeededRng(3), ctx) === null; // => true
```

## See Also

[`insertNode`](../g-n/insertNode.md) places a new operator between a parent and a child, and [`deleteNode`](deleteNode.md) removes one.
