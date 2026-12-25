# lebedevRule

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/lebedev-rule.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/lebedev-rule.ts)

**Surfaces:** functions export

**Usage**

```ts
lebedevRule(n: number): LebedevRuleResult
```

<!-- END GENERATED -->

Lebedev quadrature rule on the sphere.

## Details

- `lebedevRule(order)` returns the `{ points, weights }` of the Lebedev spherical-design quadrature of one of the available orders (odd degrees from `3` to `131` for the tabulated sets); each row of `points` lies on the unit sphere and the weights sum to `4 pi`.
- An unsupported order throws with the list of available orders.

## Examples

### Basic Examples

The order-3 rule integrates the constant over the sphere:

```ts
lebedevRule(3).weights.reduce((a, b) => a + b, 0); // => 12.566370614359178
```

## See Also

`sphericalDesign`-style rules of the geometry package cover point sets, and [`cubature`](../c-2/cubature.md) boxes the general N-D case.
