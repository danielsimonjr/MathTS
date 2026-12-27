# resolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-11.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-11.ts)

**Surfaces:** functions export

**Usage** (registered argument types)

```text
resolve(Node)
resolve(Node, Map)
resolve(Node, null)
resolve(Node, undefined)
resolve(Node, Object)
resolve(Array)
resolve(Matrix)
resolve(Array, null)
resolve(Array, undefined)
resolve(Matrix, null)
resolve(Matrix, undefined)
resolve(Array, Object)
resolve(Matrix, Object)
resolve(Array, Map)
resolve(Matrix, Map)
```

**See Also:** [`fft`](../d-h/fft.md) · [`leafCount`](../i-l/leafCount.md) · [`simplifyConstant`](../s-t/simplifyConstant.md) · [`splitUnit`](../s-t/splitUnit.md) · [`substitute`](../s-t/substitute.md)
<!-- END GENERATED -->

Replace the symbols of an expression tree with the values a scope names.

## Details

- `resolve(expr, scope)` walks the parsed tree and rebuilds it with every symbol replaced by the scope entry of the same name; a symbol the scope does not carry stays in place.
- The scope may be a plain object or a parsed `Node`, which rebinds subtree-wise; the result is a new `Node`.
- The input may be a string (parsed first), a single node or a node array.

## Examples

### Basic Examples

```ts
resolve(parse('x + 1'), { x: 2 }).toString(); // => "2 + 1"
```

## See Also

[`substitute`](../s-t/substitute.md) replaces one named node with a value. [`evaluate`](../../support/c-w/evaluate.md) computes the resulting expression.
