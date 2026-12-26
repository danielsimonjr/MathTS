# isNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isNode(x: unknown): x is Node
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is an expression-tree node of any kind.

## Details

- Requires `isNode === true` on the value itself and on its constructor prototype, so every node of the parser satisfies the guard and a plain object that only sets the flag does not.
- Returns `false` for non-objects and for `null` without throwing.
- The specific node guards (`isConstantNode`, `isOperatorNode`, ...) all require this flag as their base.

## Examples

### Basic Examples

```ts
const node = {
  isNode: true,
  constructor: { prototype: { isNode: true } },
};
isNode(node); // => true
```

### Scope

```ts
isNode({ isNode: true }); // => false
isNode('x'); // => false
```

## See Also

[`isConstantNode`](isConstantNode.md), [`isOperatorNode`](isOperatorNode.md), and [`isSymbolNode`](../i-2/isSymbolNode.md).
