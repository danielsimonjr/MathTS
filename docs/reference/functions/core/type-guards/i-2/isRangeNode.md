# isRangeNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isRangeNode(x: unknown): x is RangeNode
```

**See Also:** [`isAccessorNode`](../i-1/isAccessorNode.md) · [`isArrayNode`](../i-1/isArrayNode.md) · [`isAssignmentNode`](../i-1/isAssignmentNode.md) · [`isBlockNode`](../i-1/isBlockNode.md) · [`isChain`](../i-1/isChain.md) · [`isConditionalNode`](../i-1/isConditionalNode.md) · [`isConstantNode`](../i-1/isConstantNode.md) · [`isFunctionAssignmentNode`](../i-1/isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree range node (`1:5` inside an index).

## Details

- Requires the instance flag `isRangeNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- Returns `false` for non-objects and for `null` without throwing.
- The guards duck-type so a node that one instance of the parser built can be checked by another instance.

## Examples

### Basic Examples

```ts
const node = {
  isRangeNode: true,
  constructor: { prototype: { isNode: true } },
};
isRangeNode(node); // => true
```

### Scope

```ts
isRangeNode({ isRangeNode: true }); // => false
isRangeNode(new Range(1, 5)); // => false
```

## See Also

[`isIndexNode`](../i-1/isIndexNode.md), [`isRange`](../../factory-substrate/c-r/isRange.md), and [`isNode`](../i-1/isNode.md).
