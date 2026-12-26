# casExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/batch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/batch.ts)

**Surfaces:** functions export

**Usage**

```ts
casExpand(expr: string | MathNode): string
function casExpand(exprs: Array<string | MathNode>): Promise<string[]>;
casExpand(input: string | MathNode | Array<string | MathNode>): string | Promise<string[]>
```

**See Also:** [`casDerivative`](casDerivative.md) · [`casFactor`](casFactor.md) · [`casSimplify`](casSimplify.md)
<!-- END GENERATED -->

Expand an expression (CAS batch entry).

## Details

- `casExpand(expr)` returns the expanded expression as a string; the list form returns a Promise of the expanded expressions.

## Examples

### Basic Examples

```ts
casExpand('(x + 1)^3'); // => 'x^3 + 3*x^2 + 3*x + 1'
await casExpand(['(x + 1)^3']); // => ['x^3 + 3*x^2 + 3*x + 1']
```

## See Also

[`casFactor`](casFactor.md), [`Collect`](Collect.md), [`casSimplify`](casSimplify.md).
