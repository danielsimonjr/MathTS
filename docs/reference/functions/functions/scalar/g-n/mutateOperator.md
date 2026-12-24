# mutateOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
mutateOperator(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](identityMutation.md) · [`insertNode`](insertNode.md) · [`mutateConstant`](mutateConstant.md) · [`mutateFeature`](mutateFeature.md) · [`randomizeTree`](../p-s/randomizeTree.md)
<!-- END GENERATED -->

Mutation operator that replaces one operator of the tree with a different one from the grammar.

## Details

- Collects every operator node with a grammar alternative and every unary call whose head has another grammar candidate, then replaces one drawn node with the alternative.
- Returns `null` when the tree holds no operator or call with an alternative: a leaf-only tree, or a grammar with a single binary operator and a single unary function, cannot mutate.
- Draw weight `0.293` in `DEFAULT_MUTATION_WEIGHTS`.
- The replacement keeps arity: a binary `+` becomes another binary operator, a `sin(...)` call another unary function.

## Examples

### Basic Examples

```ts
const g = {
  variables: ['x'],
  parameters: [],
  literals: [1, 2],
  binary: ['+'],
  unary: ['sin', 'cos'],
  maxSize: 12,
};
const ctx = { grammar: g, perturbationFactor: 0.05, temperature: 1 };
const b = createScalarBuilder();
const out = mutateOperator(b.call('sin', b.symbol('x')), createSeededRng(3), ctx);
scalarToEquationString(out); // => 'cos(x)'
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
mutateOperator(createScalarBuilder().symbol('x'), createSeededRng(3), ctx) === null; // => true
```

## See Also

[`swapOperands`](../p-s/swapOperands.md) keeps the operator and moves the operands, and [`weightedMutation`](../t-z/weightedMutation.md).
