# RadonTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/radon-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/radon-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
RadonTransform(expr: string, from: readonly [string, string], to: readonly [string, string]): string
```

**See Also:** [`InverseRadonTransform`](../i-1/InverseRadonTransform.md)
<!-- END GENERATED -->

The Radon transform of a plane function.

## Details

- `RadonTransform(expr, from, to)` integrates `f(x, y)` over the line `x*cos(phi) + y*sin(phi) = p`; `from` is the plane variable pair `[x, y]` and `to` the line pair `[p, phi]`.
- The rules cover Gaussians times polynomials, powers `(x^2 + y^2 + a)^(-n)`, a polynomial on a disk `heaviside(a^2 - x^2 - y^2)`, and impulses.
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
RadonTransform('exp(-x^2 - y^2)', ['x', 'y'], ['p', 'phi']); // => 'sqrt(pi)*exp(-p^2)'
```

## See Also

[`InverseRadonTransform`](../i-1/InverseRadonTransform.md), [`FourierTransform`](../f-2/FourierTransform.md), [`htrans`](../g-h/htrans.md).
