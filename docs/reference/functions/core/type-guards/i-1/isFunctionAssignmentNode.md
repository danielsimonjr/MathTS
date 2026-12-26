# isFunctionAssignmentNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isFunctionAssignmentNode(x: unknown): x is FunctionAssignmentNode
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionNode`](isFunctionNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree function-assignment node (`f(x) = x^2`).

## Details

- Requires the instance flag `isFunctionAssignmentNode === true` and `isNode === true` on the constructor prototype of the value. A plain object that only sets the instance flag is rejected.
- Returns `false` for non-objects and for `null` without throwing.
- The guards duck-type so a node that one instance of the parser built can be checked by another instance.

## Examples

### Basic Examples

```ts
const node = {
  isFunctionAssignmentNode: true,
  constructor: { prototype: { isNode: true } },
};
isFunctionAssignmentNode(node); // => true
```

### Scope

```ts
isFunctionAssignmentNode({ isFunctionAssignmentNode: true }); // => false
isFunctionAssignmentNode('f(x) = x^2'); // => false
```

## See Also

[`isAssignmentNode`](isAssignmentNode.md), [`isFunctionNode`](isFunctionNode.md), and [`isNode`](isNode.md).
