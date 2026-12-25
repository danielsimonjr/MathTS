# le

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
le(a: unknown, b: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md)
<!-- END GENERATED -->

Elementwise `<=`, or a symbolic inequality.

## Details

- `le(a, b)` tests `a <= b` elementwise for numeric operands, and builds the `SymExpr` inequality when an operand is symbolic; `.expr` reads the text.

## Examples

### Basic Examples

```ts
le(1, 1); // => true
le('x', 'y').expr; // => 'x <= y'
```

## See Also

[`ge`](../g-h/ge.md), [`lt`](lt.md), [`gt`](../g-h/gt.md), [`eq`](../e/eq.md).
