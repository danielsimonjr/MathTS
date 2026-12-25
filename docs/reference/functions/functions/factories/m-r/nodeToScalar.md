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

- `nodeToScalar(node)` reads the parsed node tree and returns the scalar tree (`kind` tags for `number`, `symbol`, `op`, `call`) it represents, with unary minus written as `(-1)·x`; a node outside the scalar subset throws `ScalarBuildError`.
- The inverse direction is [`scalarToNode`](../s-t/scalarToNode.md), which builds the node tree from a scalar tree.

## Examples

### Basic Examples

```ts
nodeToScalar(parse('2 + 3')); // => { "kind": "op", "op": "+", "args": [{"kind": "number", "value": 2}, {"kind": "number", "value": 3}] }
nodeToScalar(parse('2 + 3')).kind; // => "op"
```

## See Also

[`scalarToNode`](../s-t/scalarToNode.md) is the inverse direction, and [`substitute`](../s-t/substitute.md) rewrites nodes in place.
