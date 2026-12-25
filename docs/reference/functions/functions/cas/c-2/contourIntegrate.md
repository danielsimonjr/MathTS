# contourIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/contour-integrate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/contour-integrate.ts)

**Surfaces:** functions export

**Usage**

```ts
contourIntegrate(expr: string, varName: string, contour: CirclePath | PolygonPath | readonly (number | Complex)[]): ContourIntegrateResult
```

<!-- END GENERATED -->

The contour integral in the complex plane.

## Details

- `contourIntegrate(expr, varName, contour)` integrates the expression along a contour: a circle `{ center, radius, turns? }`, a polygon `{ points, closed? }`, or an array of points (open unless the last point is the first).
- For a closed contour the poles inside come from `functionPoles`, and the value is `2*pi*i * sum winding * residue`; an adaptive Gauss-Legendre quadrature along the contour checks it, and gives the value itself when the integrand is not meromorphic inside or the contour is open.
- Returns a record whose `value` is a `Complex`.
- Throws a RangeError when a pole lies on the contour, or the integral does not converge.

## Examples

### Basic Examples

```ts
contourIntegrate('exp(z) / z^3', 'z', { center: 0, radius: 1 }).value.im; // => 3.1415926535897896
```

### Possible Issues

The result value is a complex record; read its parts:

```ts
contourIntegrate('exp(z) / z^3', 'z', { center: 0, radius: 1 }).value.re; // => 0
```

## See Also

[`ResidueSum`](../r/ResidueSum.md), [`functionPoles`](../f-3/functionPoles.md), [`symbolicPrincipalValue`](../s-3/symbolicPrincipalValue.md).
