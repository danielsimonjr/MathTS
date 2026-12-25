# complexExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
complexExpand(expr: string, complexVars?: readonly string[]): string
```

**See Also:** [`combine`](combine.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`fullSimplify`](../f-2/fullSimplify.md) · [`functionExpand`](../f-2/functionExpand.md) · [`normalForm`](../n-1/normalForm.md) · [`powerExpand`](../p-3/powerExpand.md) · [`reduce`](../r-1/reduce.md)
<!-- END GENERATED -->

Expand a complex-valued expression into real and imaginary parts, assuming every variable not named complex is real (Mathematica `ComplexExpand`).

## Details

- `expr` — Expression string.
- `complexVars` — Optional array of variable names to treat as complex; everything else is assumed real.
- A complex variable is split into `re(name)` and `im(name)` parts.

## Examples

### Basic Examples

```ts
complexExpand('x + I*y', ['y']); // => 'x + I*re(y) + i*I*im(y)'
```

## See Also

[`powerExpand`](../p-3/powerExpand.md) rewrites powers instead, [`fullSimplify`](../f-2/fullSimplify.md) simplifies without the split.
