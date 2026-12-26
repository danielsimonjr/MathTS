# isIndexNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isIndexNode(x: unknown): x is IndexNode
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree index node (`a[1:3]`).

## Details

- Requires the instance flag `isIndexNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- Returns `false` for non-objects and for `null` without throwing.
- The guards duck-type so a node that one instance of the parser built can be checked by another instance.

## Examples

### Basic Examples

```ts
const node = {
  isIndexNode: true,
  constructor: { prototype: { isNode: true } },
};
isIndexNode(node); // => true
```

### Scope

```ts
isIndexNode({ isIndexNode: true }); // => false
isIndexNode([1][0]); // => false
```

## See Also

[`isAccessorNode`](isAccessorNode.md), [`isRangeNode`](../i-2/isRangeNode.md), and [`isNode`](isNode.md).
