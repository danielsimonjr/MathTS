# symbolicPartialDerivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
symbolicPartialDerivative(expr: string, variable: string): string
```

**See Also:** [`combine`](../c-3/combine.md) · [`complexExpand`](../c-3/complexExpand.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`fullSimplify`](../f-2/fullSimplify.md) · [`functionExpand`](../f-2/functionExpand.md) · [`normalForm`](../n-1/normalForm.md) · [`powerExpand`](../p-3/powerExpand.md)
<!-- END GENERATED -->

Partial derivative of an expression string with respect to one variable, by symbolic differentiation rules.

## Details

- `expr` — Expression string.
- `variable` — Variable name.
- Terms free of the variable differentiate to 0; the chain, product and power rules apply to the remaining terms.

## Examples

### Basic Examples

```ts
symbolicPartialDerivative('x^2 + y', 'x'); // => '2*x^1 + 0'
```

## See Also

[[`differences`](../d-1/differences.md)](../d-1/differences.md) computes numeric differences instead, and `gradient` in code style.
