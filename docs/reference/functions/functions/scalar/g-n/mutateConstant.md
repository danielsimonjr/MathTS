# mutateConstant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
mutateConstant(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](identityMutation.md) · [`insertNode`](insertNode.md) · [`mutateFeature`](mutateFeature.md) · [`mutateOperator`](mutateOperator.md) · [`randomizeTree`](../p-s/randomizeTree.md)
<!-- END GENERATED -->

Mutation operator that perturbs one numeric leaf of the tree.

## Details

- Picks one `number` leaf uniformly at random and multiplies it by `exp(sigma * normal())`, with `sigma = ctx.perturbationFactor * ctx.temperature`; with probability `ctx.negateProbability` (default `MUTATE_CONSTANT_NEGATE_PROBABILITY`, about `0.00743`) the new value flips sign.
- Returns `null` when the tree has no numeric leaf or the grammar rejects the result.
- A draw with no numeric leaf is a no-op: the weighted draw of [`weightedMutation`](../t-z/weightedMutation.md) keeps the parent tree that generation.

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
mutateConstant(b.symbol('x'), createSeededRng(3), ctx); // => null
```

### Scope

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
const out = mutateConstant(b.op('+', [b.symbol('x'), b.number(2)]), createSeededRng(3), ctx);
scalarToEquationString(out); // => '(x + 1.9077324321027844)'
```

## See Also

[`mutateFeature`](mutateFeature.md) moves a leaf to another variable, and [`randomizeTree`](../p-s/randomizeTree.md) rebuilds the whole tree.
