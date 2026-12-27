# shLegendre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/shifted-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/shifted-orthopoly.ts)

**Surfaces:** functions export

**Usage**

```ts
shLegendre(n: number, monic = false): Poly1d
```

**See Also:** [`ZernikeR`](../y-z/ZernikeR.md) · [`shChebyt`](shChebyt.md) · [`shChebyu`](shChebyu.md) · [`shJacobi`](shJacobi.md)
<!-- END GENERATED -->

Shifted Legendre polynomial `P_n(2x - 1)` as a `Poly1d`.

## Details

- `scipy.special.sh_legendre`, degree up to 400. The coefficient of `x^k` is `(-1)^(n+k) C(n,k) C(n+k,k)`.

## Examples

### Basic Examples

```ts
shLegendre(2).coeffs; // => [6, -6, 1]
```

## See Also

[`evalShLegendre`](../e/evalShLegendre.md).
