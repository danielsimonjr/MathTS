# eq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
eq(a: unknown, b: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md) · [`isinf`](../i-2/isinf.md)
<!-- END GENERATED -->

Elementwise equality, or a symbolic equation object.

## Details

- `eq(a, b)` tests equality elementwise for numeric operands: a boolean, a boolean array, or — when an operand is symbolic — the `SymExpr` of the equation `a == b`.

## Examples

### Basic Examples

```ts
eq([1, 2], [1, 3]); // => [true, false]
```

## See Also

[`ne`](../n-o/ne.md), [`isequaln`](../i-2/isequaln.md), [`lt`](../j-l/lt.md).
