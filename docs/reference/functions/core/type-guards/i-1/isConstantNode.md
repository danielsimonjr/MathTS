# isConstantNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isConstantNode(x: unknown): x is ConstantNode
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md) · [`isFunctionNode`](isFunctionNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree constant node (`2`, `'hello'`, `true`).

## Details

- Requires the instance flag `isConstantNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- Returns `false` for non-objects and for `null` without throwing.
- The guards duck-type so a node that one instance of the parser built can be checked by another instance.

## Examples

### Basic Examples

```ts
const node = {
  isConstantNode: true,
  constructor: { prototype: { isNode: true } },
};
isConstantNode(node); // => true
```

### Scope

```ts
isConstantNode({ isConstantNode: true }); // => false
isConstantNode(2); // => false
```

## See Also

[`isNode`](isNode.md), [`isSymbolNode`](../i-2/isSymbolNode.md), and [`isFunctionNode`](isFunctionNode.md).
