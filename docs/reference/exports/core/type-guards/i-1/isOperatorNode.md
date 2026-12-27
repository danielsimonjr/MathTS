# isOperatorNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isOperatorNode(x: unknown): x is OperatorNode
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree operator node (`a + b`, `x^2`).

## Details

- Requires the instance flag `isOperatorNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- An accepted node carries the operator in `op` and its operands in `args`.
- Returns `false` for non-objects and for `null` without throwing.

## Examples

### Basic Examples

```ts
const node = {
  isOperatorNode: true,
  constructor: { prototype: { isNode: true } },
  op: '+',
  args: [],
};
isOperatorNode(node); // => true
```

### Scope

```ts
isOperatorNode({ isOperatorNode: true }); // => false
isOperatorNode(1 + 1); // => false
```

## See Also

[`isFunctionNode`](isFunctionNode.md), [`isRelationalNode`](../i-2/isRelationalNode.md), and [`isNode`](isNode.md).
