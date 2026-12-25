# ge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
ge(a: unknown, b: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`gt`](gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md) · [`isinf`](../i-2/isinf.md)
<!-- END GENERATED -->

Elementwise `>=`, or a symbolic inequality.

## Details

- `ge(a, b)` tests `a >= b` elementwise for numeric operands, and builds the `SymExpr` inequality `a >= b` when an operand is symbolic; `.expr` reads the text.

## Examples

### Basic Examples

```ts
ge(2, 1); // => true
ge('x', 0).expr; // => 'x >= 0'
```

## See Also

[`le`](../j-l/le.md), [`gt`](gt.md), [`lt`](../j-l/lt.md), [`eq`](../e/eq.md).
