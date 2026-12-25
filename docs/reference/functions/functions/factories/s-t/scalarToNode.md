# scalarToNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-14.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-14.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
scalarToNode(node: ScalarNode): MathNode
```

**See Also:** [`eigs`](../d-h/eigs.md) · [`lusolve`](../i-l/lusolve.md) · [`nodeToScalar`](../m-r/nodeToScalar.md) · [`scalarToTex`](scalarToTex.md) · [`simplify`](simplify.md) · [`simplifyScalar`](simplifyScalar.md)
<!-- END GENERATED -->

Build an expression node from a scalar tree.

## Details

- `scalarToNode(node)` converts a well-formed `ScalarNode` of the scalar subset (`symbol`, `number`, `op`, `call`, `from`) into the matching expression node (`ConstantNode`, `SymbolNode`, `OperatorNode` or `FunctionNode`); a malformed tree throws `ScalarBuildError`.
- [`scalar`](scalar) — no direct page — builds the trees: `scalar.symbol('a')`, `scalar.number(1)` and `scalar.op('/', [...])` are the constructors.

## Examples

### Basic Examples

```ts
scalarToNode(scalar.op('/', [scalar.symbol('a'), scalar.symbol('b')])).toString(); // => "a / b"
```

## See Also

[`nodeToScalar`](../m-r/nodeToScalar.md) is the inverse direction, and [`scalarToTex`](scalarToTex.md) renders the same tree as TeX.
