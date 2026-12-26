# casSimplify

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/batch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/batch.ts)

**Surfaces:** functions export

**Usage**

```ts
casSimplify(expr: string | MathNode, options?: CasSimplifyOptions): string
function casSimplify(exprs: Array<string | MathNode>, options?: CasSimplifyOptions): Promise<string[]>;
casSimplify(input: string | MathNode | Array<string | MathNode>, options?: CasSimplifyOptions): string | Promise<string[]>
```

**See Also:** [`casDerivative`](casDerivative.md) · [`casExpand`](casExpand.md) · [`casFactor`](casFactor.md)
<!-- END GENERATED -->

Simplify an expression (CAS batch entry).

## Details

- `casSimplify(expr, options?)` returns the simplified expression as a string; the list form returns a Promise.
- `options` carries `assumptions`, `complexityFunction`, `excludedForms`, `transformationFunctions` and `timeConstraint`.

## Examples

### Basic Examples

```ts
casSimplify('x*x + x*x'); // => '2*x^2'
await casSimplify(['x*x + x*x']); // => ['2*x^2']
```

## See Also

[`refine`](../r/refine.md), [`casDerivative`](casDerivative.md), [`casFactor`](casFactor.md).
