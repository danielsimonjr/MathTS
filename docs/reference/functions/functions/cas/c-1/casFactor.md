# casFactor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/batch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/batch.ts)

**Surfaces:** functions export

**Usage**

```ts
casFactor(expr: string | MathNode, options?: FactorOptions): string
function casFactor(exprs: Array<string | MathNode>, options?: FactorOptions): Promise<string[]>;
casFactor(input: string | MathNode | Array<string | MathNode>, options?: FactorOptions): string | Promise<string[]>
```

**See Also:** [`casDerivative`](casDerivative.md) · [`casExpand`](casExpand.md) · [`casSimplify`](casSimplify.md)
<!-- END GENERATED -->

Factor an expression (CAS batch entry).

## Details

- `casFactor(expr)` returns the factored expression as a string; the list form takes the options of `Factor` (`modulus`, `gaussianIntegers`, `extension`) and returns a Promise.

## Examples

### Basic Examples

```ts
casFactor('x^2 - y^2'); // => '(x - y)*(x + y)'
await casFactor(['x^2 - y^2']); // => ['(x - y)*(x + y)']
```

## See Also

[`Factor`](../f-1/Factor.md), [`casExpand`](casExpand.md), [`casSimplify`](casSimplify.md).
