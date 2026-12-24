# identityMutation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
identityMutation(node: ScalarNode, _rng?: SeededRng, _ctx?: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`insertNode`](insertNode.md) · [`mutateConstant`](mutateConstant.md) · [`mutateFeature`](mutateFeature.md) · [`mutateOperator`](mutateOperator.md) · [`randomizeTree`](../p-s/randomizeTree.md)
<!-- END GENERATED -->

Mutation operator that returns the tree unchanged: the evolution's "no change" draw.

## Details

- Returns the same `ScalarNode`; it never returns `null` and never reads the RNG or the context.
- Serves as the neutral operator of the weighted draw in [`weightedMutation`](../t-z/weightedMutation.md): a tree that is drawn with the `identity` weight (`0.273` in the default weights) carries over to the next generation unmodified.
- Signature matches every mutation operator: `(node, rng, ctx) => ScalarNode | null`.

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
const node = createScalarBuilder().op('+', [
  createScalarBuilder().symbol('x'),
  createScalarBuilder().number(2),
]);
identityMutation(node) === node; // => true
```

## See Also

[`weightedMutation`](../t-z/weightedMutation.md) for the weighted draw over all operators, and [`randomizeTree`](../p-s/randomizeTree.md) at the opposite end of the weight range.
