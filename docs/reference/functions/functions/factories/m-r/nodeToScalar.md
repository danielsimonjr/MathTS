# nodeToScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-14.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-14.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nodeToScalar(node: MathNode): ScalarNode
```

**See Also:** [`eigs`](../d-h/eigs.md) · [`lusolve`](../i-l/lusolve.md) · [`scalarToNode`](../s-t/scalarToNode.md) · [`scalarToTex`](../s-t/scalarToTex.md) · [`simplify`](../s-t/simplify.md) · [`simplifyScalar`](../s-t/simplifyScalar.md)
<!-- END GENERATED -->

Convert a constant expression node into its scalar value.

## Details

- `nodeToScalar(node)` reads the parsed node tree and returns the plain value the tree carries: a number node gives its value, and an operator node over constants keeps the whole sub-tree, as the bridge kind preserves it.
- The inverse direction is [`scalarToNode`](../s-t/scalarToNode.md), which builds the bridge representation from a plain value.

## Examples

### Basic Examples

```ts
nodeToScalar(parse('2 + 3')); // => { "kind": "op", "op": "+", "args": [{"kind": "number", "value": 2}, {"kind": "number", "value": 3}] }
```

## See Also

[`scalarToNode`](../s-t/scalarToNode.md) is the inverse direction, and [`substitute`](../s-t/substitute.md) rewrites nodes in place.
