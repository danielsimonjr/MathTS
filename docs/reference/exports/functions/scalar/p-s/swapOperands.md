# swapOperands

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
swapOperands(node: ScalarNode, rng: SeededRng, ctx: ScalarMutationContext): ScalarNode | null
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](../g-n/identityMutation.md) · [`insertNode`](../g-n/insertNode.md) · [`mutateConstant`](../g-n/mutateConstant.md) · [`mutateFeature`](../g-n/mutateFeature.md) · [`mutateOperator`](../g-n/mutateOperator.md)
<!-- END GENERATED -->

Mutation operator that swaps two operands of one operator node.

## Details

- Collects every operator node of the grammar and reorders the operands of one drawn node: with two operands it swaps them; with `n` operands it swaps the first two drawn indices, which keeps one operand in place when `n > 2`.
- Returns `null` when the tree holds no operator node of the grammar.
- Draw weight `0.198` in `DEFAULT_MUTATION_WEIGHTS`.
- For commutative operators the equation string is unchanged; the mutation matters for non-commutative operators such as `-` or `/`.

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
const out = swapOperands(
  b.op('*', [b.symbol('x'), b.op('+', [b.symbol('x'), b.number(2)])]),
  createSeededRng(3),
  ctx
);
scalarToEquationString(out); // => '(x * (2 + x))'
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
swapOperands(createScalarBuilder().symbol('x'), createSeededRng(3), ctx); // => null
```

## See Also

[`mutateOperator`](../g-n/mutateOperator.md) changes the operator instead of the operands, and [`rotateTree`](rotateTree.md).
