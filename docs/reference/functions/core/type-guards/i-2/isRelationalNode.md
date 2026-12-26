# isRelationalNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isRelationalNode(x: unknown): x is RelationalNode
```

**See Also:** [`isAccessorNode`](../i-1/isAccessorNode.md) · [`isArrayNode`](../i-1/isArrayNode.md) · [`isAssignmentNode`](../i-1/isAssignmentNode.md) · [`isBlockNode`](../i-1/isBlockNode.md) · [`isChain`](../i-1/isChain.md) · [`isConditionalNode`](../i-1/isConditionalNode.md) · [`isConstantNode`](../i-1/isConstantNode.md) · [`isFunctionAssignmentNode`](../i-1/isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree relational node (`a < b`).

## Details

- Requires the instance flag `isRelationalNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- Returns `false` for non-objects and for `null` without throwing.
- The guards duck-type so a node that one instance of the parser built can be checked by another instance.

## Examples

### Basic Examples

```ts
const node = {
  isRelationalNode: true,
  constructor: { prototype: { isNode: true } },
};
isRelationalNode(node); // => true
```

### Scope

```ts
isRelationalNode({ isRelationalNode: true }); // => false
isRelationalNode(1 < 2); // => false
```

## See Also

[`isOperatorNode`](../i-1/isOperatorNode.md), [`isConditionalNode`](../i-1/isConditionalNode.md), and [`isNode`](../i-1/isNode.md).
