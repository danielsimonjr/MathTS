# isAccessorNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isAccessorNode(x: unknown): x is AccessorNode
```

**See Also:** [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md) · [`isFunctionNode`](isFunctionNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree accessor node (`obj.prop`, `obj['prop']`).

## Details

- Requires the instance flag `isAccessorNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- Returns `false` for non-objects and for `null` without throwing.
- The guards duck-type so a node that one instance of the parser built can be checked by another instance.

## Examples

### Basic Examples

```ts
const accessor = {
  isAccessorNode: true,
  constructor: { prototype: { isNode: true } },
};
isAccessorNode(accessor); // => true
```

### Scope

```ts
isAccessorNode({ isAccessorNode: true }); // => false
isAccessorNode(null); // => false
```

## See Also

[`isNode`](isNode.md), [`isIndexNode`](isIndexNode.md), and [`isSymbolNode`](../i-2/isSymbolNode.md).
