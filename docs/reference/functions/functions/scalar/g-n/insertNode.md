# insertNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
insertNode(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](identityMutation.md) · [`mutateConstant`](mutateConstant.md) · [`mutateFeature`](mutateFeature.md) · [`mutateOperator`](mutateOperator.md) · [`randomizeTree`](../p-s/randomizeTree.md)
<!-- END GENERATED -->

Mutation operator that inserts a new operator between a parent node and one of its children.

## Details

- Collects every parent-child edge of the tree, draws one, and replaces the child with the drawn multi-argument operator over it and new leaves.
- Returns `null` when the grammar has no multi-argument operator or the tree has no parent-child edge (a single leaf).
- Draw weight `0.0112`, the smallest of the tree-edit operators in `DEFAULT_MUTATION_WEIGHTS`.
- Like [`addNode`](../a-f/../a-f/addNode.md), the result grows the tree; the difference is that the drawn subtree stays in place instead of being wrapped.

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
const b = createScalarBuilder();
const out = insertNode(b.op('+', [b.symbol('x'), b.number(2)]), createSeededRng(3), ctx);
scalarToEquationString(out); // => '(x + (2 + 1))'
```

### Properties and Relations

```ts
const g = {
  variables: ['x'],
  parameters: [],
  literals: [1, 2],
  binary: ['+'],
  unary: ['sin'],
  maxSize: 12,
};
const ctx = { grammar: g, perturbationFactor: 0.05, temperature: 1 };
insertNode(createScalarBuilder().symbol('x'), createSeededRng(3), ctx) === null; // => true
```

## See Also

[`addNode`](../a-f/../a-f/addNode.md) wraps a subtree instead of keeping it in place, and [`deleteNode`](../a-f/deleteNode.md).
