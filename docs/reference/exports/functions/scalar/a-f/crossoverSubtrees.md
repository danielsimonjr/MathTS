# crossoverSubtrees

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
crossoverSubtrees(left: ScalarNode, right: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](addNode.md) · [`deleteNode`](deleteNode.md) · [`identityMutation`](../g-n/identityMutation.md) · [`insertNode`](../g-n/insertNode.md) · [`mutateConstant`](../g-n/mutateConstant.md) · [`mutateFeature`](../g-n/mutateFeature.md) · [`mutateOperator`](../g-n/mutateOperator.md) · [`randomizeTree`](../p-s/randomizeTree.md)
<!-- END GENERATED -->

Crossover operator that grafts one subtree of `right` into `left`.

## Details

- Draws one node from `left` and one from `right`, replaces the left node with the right subtree, and returns the graft; `null` when either tree is empty or the grammar rejects the graft.
- The inputs stay untouched — the function returns a new tree.
- Runs after the mutations inside each offspring step of the search, when two parents are combined.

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
const out = crossoverSubtrees(
  b.op('+', [b.symbol('x'), b.number(1)]),
  b.op('*', [b.symbol('x'), b.number(3)]),
  createSeededRng(3),
  ctx
);
scalarToEquationString(out); // => '(x + (x * 3))'
```

### Properties and Relations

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
const out = crossoverSubtrees(
  createScalarBuilder().symbol('x'),
  createScalarBuilder().symbol('x'),
  createSeededRng(3),
  ctx
);
scalarToEquationString(out); // => 'x'
```

## See Also

[`addNode`](addNode.md) grows a single tree, and [`weightedMutation`](../t-z/weightedMutation.md).
