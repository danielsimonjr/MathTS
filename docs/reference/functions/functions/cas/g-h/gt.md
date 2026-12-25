# gt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
gt(a: unknown, b: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](ge.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md) · [`isinf`](../i-2/isinf.md)
<!-- END GENERATED -->

Elementwise `>`, or a symbolic inequality.

## Details

- `gt(a, b)` tests `a > b` elementwise for numeric operands, and builds the `SymExpr` inequality when an operand is symbolic; `.expr` reads the text.

## Examples

### Basic Examples

```ts
gt(2, 1); // => true
gt('x', 0).expr; // => 'x > 0'
```

## See Also

[`ge`](ge.md), [`lt`](../j-l/lt.md), [`le`](../j-l/le.md), [`ne`](../n-o/ne.md).
