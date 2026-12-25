# Decompose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
Decompose(poly: string, variable?: string): string[]
```

**See Also:** [`Coefficient`](../c-1/Coefficient.md) · [`CoefficientArrays`](../c-1/CoefficientArrays.md) · [`CoefficientList`](../c-1/CoefficientList.md) · [`Collect`](../c-1/Collect.md) · [`Discriminant`](Discriminant.md) · [`Exponent`](../e/Exponent.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md) · [`Resultant`](../r/Resultant.md)
<!-- END GENERATED -->

A polynomial split into composed factors.

## Details

- `Decompose(poly, variable?)` writes the polynomial in one variable as `f(g(x))` with a non-trivial inner polynomial `g`, and returns the factors outer first, or the polynomial alone when no composition exists.

## Examples

### Basic Examples

```ts
Decompose('x^4 + 2*x^2 + 1', 'x'); // => ['x^2 + 2*x + 1', 'x^2']
```

### See Also

`[Factor](../f-1/Factor.md)`, `[Collect](../c-1/Collect.md)`, `[horner](../g-h/horner.md)`
