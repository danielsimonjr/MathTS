# powerExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
powerExpand(expr: string, options?: { assumptions?: AssumptionInput }): string
```

**See Also:** [`combine`](../c-3/combine.md) · [`complexExpand`](../c-3/complexExpand.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`fullSimplify`](../f-2/fullSimplify.md) · [`functionExpand`](../f-2/functionExpand.md) · [`normalForm`](../n-1/normalForm.md) · [`reduce`](../r-1/reduce.md)
<!-- END GENERATED -->

Expand powers, roots, and logarithms over the parsed AST (Mathematica `PowerExpand`), respecting active or passed assumptions.

## Details

- `expr` — Expression string.
- `local` — Optional local assumptions. Under the default (no) assumptions `sqrt(x^2)` becomes `x`; with `x < 0` it becomes `-x`; with `x in Reals` it becomes `abs(x)`.
- Rewrites include `(a*b)^c -> a^c * b^c`, `sqrt(a*b) -> sqrt(a)*sqrt(b)`, `log(a*b) -> log(a) + log(b)`, and `log(exp(x)) -> x`.

## Examples

### Basic Examples

```ts
powerExpand('(x*y)^2'); // => 'x^2 * y^2'
powerExpand('sqrt(x*y)', { x: 'positive' }); // => 'sqrt(x)*sqrt(y)'
```

## See Also

[`functionExpand`](../f-2/functionExpand.md) expands function applications, [`fullSimplify`](../f-2/fullSimplify.md) simplifies.
