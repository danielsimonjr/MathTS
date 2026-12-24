# deleteNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
deleteNode(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](addNode.md) · [`crossoverSubtrees`](crossoverSubtrees.md) · [`identityMutation`](../g-n/identityMutation.md) · [`insertNode`](../g-n/insertNode.md) · [`mutateConstant`](../g-n/mutateConstant.md) · [`mutateFeature`](../g-n/mutateFeature.md) · [`mutateOperator`](../g-n/mutateOperator.md) · [`randomizeTree`](../p-s/randomizeTree.md)
<!-- END GENERATED -->

Mutation operator that replaces one operator node with one of its operands.

## Details

- Collects every operator node of the grammar, draws one, and keeps one of its operands in place; the other operands of the node are dropped from the tree.
- Returns `null` when the tree holds no operator node of the grammar.
- Draw weight `0.87` in `DEFAULT_MUTATION_WEIGHTS`.
- The result shrinks the tree, the counterpart of [`addNode`](addNode.md).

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
const out = deleteNode(b.op('+', [b.symbol('x'), b.number(2)]), createSeededRng(3), ctx);
scalarToEquationString(out); // => 'x'
```

### Scope (null on a leaf-only tree)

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
deleteNode(createScalarBuilder().number(5), createSeededRng(3), ctx) === null; // => true
```

## See Also

[`addNode`](addNode.md) and [`insertNode`](../g-n/insertNode.md) grow the tree, and [`randomizeTree`](../p-s/randomizeTree.md).
