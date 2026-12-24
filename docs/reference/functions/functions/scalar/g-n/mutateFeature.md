# mutateFeature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
mutateFeature(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](identityMutation.md) · [`insertNode`](insertNode.md) · [`mutateConstant`](mutateConstant.md) · [`mutateOperator`](mutateOperator.md) · [`randomizeTree`](../p-s/randomizeTree.md)
<!-- END GENERATED -->

Mutation operator that points one leaf symbol at a different variable of the grammar.

## Details

- Picks one `symbol` leaf uniformly at random and replaces its name with another entry of `ctx.grammar.variables`, drawn uniformly from the grammar's variables.
- Returns `null` when the grammar lists fewer than two variables or the tree has no symbol leaf, so a one-variable grammar can never move a leaf.
- Draw weight `0.1` in `DEFAULT_MUTATION_WEIGHTS`.

## Examples

### Basic Examples

```ts
const g = {
  variables: ['x', 'y'],
  parameters: [],
  literals: [1, 2],
  binary: ['+', '*'],
  unary: ['sin'],
  maxSize: 12,
};
const ctx = { grammar: g, perturbationFactor: 0.05, temperature: 1 };
mutateFeature(createScalarBuilder().symbol('x'), createSeededRng(3), ctx) === null; // => false
```

### Scope

```ts
const g = {
  variables: ['x', 'y'],
  parameters: [],
  literals: [1, 2],
  binary: ['+', '*'],
  unary: ['sin'],
  maxSize: 12,
};
const ctx = { grammar: g, perturbationFactor: 0.05, temperature: 1 };
const b = createScalarBuilder();
const out = mutateFeature(b.symbol('x'), createSeededRng(3), ctx);
scalarToEquationString(out); // => 'y'
```

## See Also

[`mutateConstant`](mutateConstant.md) perturbs numbers, and [`deleteNode`](../a-f/deleteNode.md) removes a subtree.
