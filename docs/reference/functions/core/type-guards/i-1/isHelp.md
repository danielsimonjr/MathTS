# isHelp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isHelp(x: unknown): x is Help
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is a Help object.

## Details

- Requires `isHelp === true` on the constructor prototype of the value. An instance flag on a plain object is not enough, because fake instances bypass the real class and are rejected on purpose.
- Returns `false` for non-objects and for `null` without throwing.
- Help objects are produced by the help factory of the factory substrate.

## Examples

### Basic Examples

```ts
isHelp({}); // => false
```

### Scope

```ts
isHelp({ isHelp: true }); // => false
```

## See Also

[`isChain`](isChain.md), [`isResultSet`](../i-2/isResultSet.md), and [`isFunction`](isFunction.md).
