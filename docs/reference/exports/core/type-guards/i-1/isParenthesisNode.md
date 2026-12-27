# isParenthesisNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isParenthesisNode(x: unknown): x is ParenthesisNode
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree parenthesis node.

## Details

- Requires the instance flag `isParenthesisNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- Returns `false` for non-objects and for `null` without throwing.
- The guards duck-type so a node that one instance of the parser built can be checked by another instance.

## Examples

### Basic Examples

```ts
const node = {
  isParenthesisNode: true,
  constructor: { prototype: { isNode: true } },
};
isParenthesisNode(node); // => true
```

### Scope

```ts
isParenthesisNode({ isParenthesisNode: true }); // => false
isParenthesisNode(null); // => false
```

## See Also

[`isNode`](isNode.md), [`isOperatorNode`](isOperatorNode.md), and [`isConditionalNode`](isConditionalNode.md).
