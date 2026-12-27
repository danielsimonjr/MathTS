# simplifyConstants

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-mutate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-mutate.ts)

**Surfaces:** functions export

**Usage**

```ts
simplifyConstants(node: ScalarNode): ScalarNode
```

**See Also:** [`addNode`](../a-f/addNode.md) · [`crossoverSubtrees`](../a-f/crossoverSubtrees.md) · [`deleteNode`](../a-f/deleteNode.md) · [`identityMutation`](../g-n/identityMutation.md) · [`insertNode`](../g-n/insertNode.md) · [`mutateConstant`](../g-n/mutateConstant.md) · [`mutateFeature`](../g-n/mutateFeature.md) · [`mutateOperator`](../g-n/mutateOperator.md)
<!-- END GENERATED -->

Mutation operator that folds every numeric-only subtree into one number.

## Details

- Walks the tree and replaces every `op` or `call` node whose leaves are all numeric constants with the value [`evaluateScalar`](../a-f/evaluateScalar.md) computes on it; the walk re-derives each subtree once, so a fully numeric tree collapses to a single `number` leaf.
- Leaves keep their place: a subtree with at least one symbol or parameter leaf is untouched.
- Signature is `(node) => ScalarNode` — no RNG or context, unlike the other mutation operators.
- Draw weight `0.00209` in `DEFAULT_MUTATION_WEIGHTS`.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
scalarToEquationString(simplifyConstants(b.op('+', [b.number(1), b.number(2)]))); // => '3'
scalarToEquationString(simplifyConstants(b.op('+', [b.symbol('x'), b.number(1)]))); // => '(x + 1)'
```

## See Also

[`mutateConstant`](../g-n/mutateConstant.md) for the stochastic counterpart, and [`evaluateScalar`](../a-f/evaluateScalar.md) for the folding evaluation itself.
