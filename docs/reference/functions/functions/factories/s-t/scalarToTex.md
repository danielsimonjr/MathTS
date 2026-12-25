# scalarToTex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-14.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-14.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
scalarToTex(node: ScalarNode, options?: StringOptions): string
```

**See Also:** [`eigs`](../d-h/eigs.md) · [`lusolve`](../i-l/lusolve.md) · [`nodeToScalar`](../m-r/nodeToScalar.md) · [`scalarToNode`](scalarToNode.md) · [`simplify`](simplify.md) · [`simplifyScalar`](simplifyScalar.md)
<!-- END GENERATED -->

Render a scalar tree as TeX.

## Details

- `scalarToTex(node)` reads a `ScalarNode` of the scalar subset and returns the TeX string of the expression node it builds; it also accepts the raw number-kind wrapper (`{ kind: 'number', value: 4 }`).
- An options object passes through to the node's `toTex`, and a custom handler merges with the registry handlers.
- A plain number without the kind wrapper throws `ScalarBuildError`.

## Examples

### Basic Examples

```ts
scalarToTex(scalar.op('/', [scalar.symbol('x'), scalar.symbol('y')])); // => "\\frac{ x}{ y}"
```

## See Also

[`scalarToNode`](scalarToNode.md) builds the node of the same value, and [`nodeToScalar`](../m-r/nodeToScalar.md) reads the scalar tree back out of a node.

Render a scalar-bridge kind value as TeX.

## Details

- `scalarToTex(scalar)` reads the same bridge object [`scalarToNode`](scalarToNode.md) reads and returns the TeX string of its value; a plain number without the wrapper throws `ScalarBuildError`.
- The constant sub-tree renders exactly as the node tree would, so the bridge kinds carry no separate TeX rules.

## Examples

### Basic Examples

```ts
scalarToTex({ kind: 'number', value: 4 }); // => "4"
```

## See Also

[`scalarToNode`](scalarToNode.md) builds the node of the same value, and `nodeToScalar` reads the bridge value back out of a node.
