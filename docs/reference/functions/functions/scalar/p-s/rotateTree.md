# rotateTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
rotateTree(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](../g-n/identityMutation.md) · [`insertNode`](../g-n/insertNode.md) · [`mutateConstant`](../g-n/mutateConstant.md) · [`mutateFeature`](../g-n/mutateFeature.md) · [`mutateOperator`](../g-n/mutateOperator.md)
<!-- END GENERATED -->

Mutation operator that rotates one binary subtree above a two-operand child.

## Details

- Draws one binary operator node that owns a two-operand binary child and pivots the child's other operand above it; the drawn node must have exactly two operands and its pivot must be a two-operand operator, otherwise the node is skipped.
- Returns `null` when the tree holds no such pair, the most common `null` case of the tree-edit operators, since it is the highest-weighted draw (`4.26`) in `DEFAULT_MUTATION_WEIGHTS`.
- Pivoting is an AVL-style left or right rotation: `(a + b) * x` rotates to `x + (1 * x)` under the sample seed, which keeps the leaves but changes which operator sits at the root.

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
const out = rotateTree(
  b.op('*', [b.op('+', [b.symbol('x'), b.number(1)]), b.symbol('x')]),
  createSeededRng(3),
  ctx
);
scalarToEquationString(out); // => '(x + (1 * x))'
```

### Scope (null on a shallow tree)

```ts
const g = {
  variables: ['x'],
  parameters: [],
  literals: [1],
  binary: ['+'],
  unary: ['sin'],
  maxSize: 12,
};
const ctx = { grammar: g, perturbationFactor: 0.05, temperature: 1 };
rotateTree(
  createScalarBuilder().op('+', [
    createScalarBuilder().symbol('x'),
    createScalarBuilder().number(1),
  ]),
  createSeededRng(3),
  ctx
) === null; // => true
```

## See Also

[`swapOperands`](swapOperands.md) reorders operands in place, and [`randomizeTree`](randomizeTree.md) rebuilds from scratch.
