# isConditionalNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isConditionalNode(x: unknown): x is ConditionalNode
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md) · [`isFunctionNode`](isFunctionNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree conditional node (`a ? b : c`).

## Details

- Requires the instance flag `isConditionalNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- Returns `false` for non-objects and for `null` without throwing.
- The guards duck-type so a node that one instance of the parser built can be checked by another instance.

## Examples

### Basic Examples

```ts
const node = {
  isConditionalNode: true,
  constructor: { prototype: { isNode: true } },
};
isConditionalNode(node); // => true
```

### Scope

```ts
isConditionalNode({ isConditionalNode: true }); // => false
isConditionalNode(true); // => false
```

## See Also

[`isNode`](isNode.md), [`isOperatorNode`](isOperatorNode.md), and [`isRelationalNode`](../i-2/isRelationalNode.md).
