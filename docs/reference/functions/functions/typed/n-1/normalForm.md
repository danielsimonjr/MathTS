# normalForm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
normalForm(expr: string): string
```

**See Also:** [`combine`](../c-3/combine.md) · [`complexExpand`](../c-3/complexExpand.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`fullSimplify`](../f-2/fullSimplify.md) · [`functionExpand`](../f-2/functionExpand.md) · [`powerExpand`](../p-3/powerExpand.md) · [`reduce`](../r-1/reduce.md)
<!-- END GENERATED -->

Convert an expression to a canonical normal form, so equal polynomials compare equal as strings.

## Details

- `expr` — Expression string.
- The canonical form orders the terms and factors of a polynomial; non-polynomial parts stay as written.

## Examples

### Basic Examples

```ts
normalForm('y^2*x + 2*x'); // => '2*x + y^2*x'
```

## See Also

[[`expand`](../e-1/expand.md)](../e-1/expand.md) and [[`collect`](../c-3/collect.md)](../c-3/collect.md) produce related canonical forms.
