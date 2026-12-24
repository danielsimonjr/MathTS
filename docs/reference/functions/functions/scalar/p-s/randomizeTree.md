# randomizeTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
randomizeTree(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](../g-n/identityMutation.md) · [`insertNode`](../g-n/insertNode.md) · [`mutateConstant`](../g-n/mutateConstant.md) · [`mutateFeature`](../g-n/mutateFeature.md) · [`mutateOperator`](../g-n/mutateOperator.md)
<!-- END GENERATED -->

Mutation operator that replaces the whole tree with a freshly grown random tree of the grammar.

## Details

- Ignores the input tree and grows a new one with the grammar's operator and leaf pools, up to `ctx.grammar.maxSize` nodes; the result is accepted only when the grammar accepts it.
- Returns `null` when `maxSize` is below `1` or a grown tree fails the grammar check.
- Draw weight `0.000502`, the smallest in `DEFAULT_MUTATION_WEIGHTS` — the restart draw of the evolution.
- The tree it grows depends only on the seed: the same seed produces the same new tree across runs, so the example below is reproducible.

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
const out = randomizeTree(createScalarBuilder().symbol('x'), createSeededRng(3), ctx);
scalarToEquationString(out); // => 'sin(sin((x + (2 + (x * 2)))))'
```

### Scope

```ts
const g = {
  variables: ['x'],
  parameters: [],
  literals: [1, 2],
  binary: ['+', '*'],
  unary: ['sin'],
  maxSize: 3,
};
const ctx = { grammar: g, perturbationFactor: 0.05, temperature: 1 };
const out = randomizeTree(createScalarBuilder().symbol('x'), createSeededRng(3), ctx);
scalarToEquationString(out); // => 'sin(sin(2))'
```

## See Also

[`weightedMutation`](../t-z/weightedMutation.md) draws over all operators, and [`mutateFeature`](../g-n/mutateFeature.md).
