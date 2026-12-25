# curl

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
curl(exprs: string[], vars: string[]): [string, string, string]
curl(exprs: string[], vars: string[], scope: Record<string, f64>): [f64, f64, f64]
curl(exprs: string[], vars: string[], scope?: Record<string, f64>): [f64, f64, f64] | [string, string, string]
```

**See Also:** [`asymptotic`](../a-2/asymptotic.md) · [`groebnerBasis`](../g-h/groebnerBasis-2.md) · [`minimalPolynomial`](../m/minimalPolynomial.md) · [`odeGeneral`](../n-o/odeGeneral.md) · [`piecewise`](../p-q/piecewise.md)
<!-- END GENERATED -->

The curl of a three-component vector field.

## Details

- `curl(exprs, vars, scope?)` returns `[curl_x, curl_y, curl_z]` of the field with three components; without `scope` the entries are expression texts, and with it numbers.

## Examples

### Basic Examples

```ts
curl(['-y', 'x', '0'], ['x', 'y', 'z']); // => ['0', '0', '2']
```

## See Also

[`divergence`](../d-2/divergence.md), [`jacobian`](../j-l/jacobian.md), [`vectorPotential`](../t-z/vectorPotential.md).
