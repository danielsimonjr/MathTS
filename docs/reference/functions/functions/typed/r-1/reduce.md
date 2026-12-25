# reduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
reduce(expr: string): string
```

**See Also:** [`combine`](../c-3/combine.md) · [`complexExpand`](../c-3/complexExpand.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`fullSimplify`](../f-2/fullSimplify.md) · [`functionExpand`](../f-2/functionExpand.md) · [`normalForm`](../n-1/normalForm.md) · [`powerExpand`](../p-3/powerExpand.md)
<!-- END GENERATED -->

Reduce an expression or single-variable polynomial inequality to its simplest form.

## Details

- `expr` — Expression or inequality string.
- Purely numeric expressions are evaluated.
- One-variable linear and quadratic inequalities reduce to intervals or solved comparisons, with strict operators kept strict.

## Examples

### Basic Examples

```ts
reduce('2*x + 1 > 5'); // => 'x > 2'
reduce('x^2 < 4'); // => '-2 < x && x < 2'
reduce('(3+4)*2'); // => '14'
```

## See Also

[`fullSimplify`](../f-2/fullSimplify.md) generalizes to arbitrary expressions.
