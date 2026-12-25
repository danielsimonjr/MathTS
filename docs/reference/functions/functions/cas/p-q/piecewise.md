# piecewise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
piecewise(conditions: string[], values: string[]): (scope: Record<string, f64>) => f64
```

**See Also:** [`asymptotic`](../a-2/asymptotic.md) · [`curl`](../c-2/curl.md) · [`groebnerBasis`](../g-h/groebnerBasis-2.md) · [`minimalPolynomial`](../m/minimalPolynomial.md) · [`odeGeneral`](../n-o/odeGeneral.md)
<!-- END GENERATED -->

The piecewise-defined function of conditions.

## Details

- `piecewise(conditions, values)` builds the callable that evaluates each condition in order and gives the value of the first that holds.
- `values` needs at least as many entries as `conditions`.

## Examples

### Basic Examples

```ts
piecewise(['x < 0', 'x >= 0'], ['-x', 'x'])({ x: -3 }); // => 3
```

## See Also

[`regionFunction`](../r/regionFunction.md), [`isAlways`](../i-2/isAlways.md), [`inDomain`](../i-1/inDomain.md).
