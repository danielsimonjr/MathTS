# LogicalExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-logic/logic-cad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-logic/logic-cad.ts)

**Surfaces:** functions export

**Usage**

```ts
LogicalExpand(expr: string | SymValue): string
```

**See Also:** [`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md) · [`Exists`](../e/Exists.md) · [`ForAll`](../f-1/ForAll.md) · [`isAlways`](../i-2/isAlways.md)
<!-- END GENERATED -->

Expand a Boolean formula into simplified disjunctive normal form.

## Details

- `LogicalExpand(expr)` applies De Morgan's laws, distributivity, implication and equivalence elimination, absorption and complementary cancellation; the result is a DNF formula string, `'true'` or `'false'`.
- The operators are `&&`/`and`, `||`/`or`, `!`/`~`/`not`, `xor`, `=>`/`->`/`implies`, `<=>`/`iff`, the constants `true`/`false`, and relational atoms such as `x > 0`.
- Throws a TypeError when `expr` is empty or not a string or `SymExpr`.

## Examples

### Basic Examples

```ts
LogicalExpand('(x > 0) => (y > 1)'); // => 'x <= 0 || y > 1'
```

## See Also

[`ForAll`](../f-1/ForAll.md), [`Exists`](../e/Exists.md), [`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md), [`isAlways`](../i-2/isAlways.md).
