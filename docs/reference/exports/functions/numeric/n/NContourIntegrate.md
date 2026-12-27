# NContourIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/contour-and-principal-value.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/contour-and-principal-value.ts)

**Surfaces:** functions export

**Usage**

```ts
NContourIntegrate(f: ComplexIntegrand, contour: Contour, options: SingularIntegralOptions = {}): ContourIntegralResult
```

**See Also:** [`principalValue`](../p/principalValue.md)
<!-- END GENERATED -->

Contour integral of a complex function (Wolfram `NContourIntegrate`).

## Details

- `NContourIntegrate(f, contour, options?)` integrates the complex integrand along the contour by adaptive Gauss-Kronrod quadrature per smooth piece; the contour is a circle `{ center, radius }` (counterclockwise), a polyline (points or `{ points, closed }`), or a parametric curve `{ z, dz, from, to }`.
- The result carries `value` (a `Complex`) and the error estimate; the residue theorem gives the classic check `NContourIntegrate(1/z, unit circle) = 2 pi i`.

## Examples

### Basic Examples

The residue of `1/z` at 0, integrated over the unit circle:

```ts
NContourIntegrate((z) => new Complex(1, 0).divide(z), { center: 0, radius: 1 }).value.im; // => 6.283185307179588
```

## See Also

[`principalValue`](../p/principalValue.md) handles pole-dented real integrals, and [`quadgk`](../q/quadgk.md) runs the same rule on the real line.
