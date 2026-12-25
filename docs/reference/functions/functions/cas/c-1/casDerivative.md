# casDerivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/batch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/batch.ts)

**Surfaces:** functions export

**Usage**

```ts
casDerivative(expr: string | MathNode, variable: string): string
function casDerivative(exprs: Array<string | MathNode>, variable: string): Promise<string[]>;
casDerivative(input: string | MathNode | Array<string | MathNode>, variable: string): string | Promise<string[]>
```

**See Also:** [`casExpand`](casExpand.md) · [`casFactor`](casFactor.md) · [`casSimplify`](casSimplify.md)
<!-- END GENERATED -->

Differentiate an expression (CAS batch entry).

## Details

- `casDerivative(expr, variable)` returns the derivative as a string; `casDerivative(exprs, variable)` over a list returns a Promise of the derivatives.
- It is the batch entry of the symbolic differentiation, with the derivative rules of `D`.

## Examples

### Basic Examples

```ts
casDerivative('x^3 + x', 'x'); // => '3 * x ^ 2 + 1'
```

### Properties & Relations

The list form returns a Promise and its values stay in prose: `casDerivative(['x^2', 'x^3'], 'x')` gives `['2*x', '3*x^2']`.

## See Also

[`D`](../d-1/D.md), [`casSimplify`](casSimplify.md), [`casExpand`](casExpand.md).
