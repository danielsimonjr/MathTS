# shJacobi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/shifted-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/shifted-orthopoly.ts)

**Surfaces:** functions export

**Usage**

```ts
shJacobi(n: number, p: number, q: number, monic = false): Poly1d
```

**See Also:** [`ZernikeR`](../y-z/ZernikeR.md) · [`shChebyt`](shChebyt.md) · [`shChebyu`](shChebyu.md) · [`shLegendre`](shLegendre.md)
<!-- END GENERATED -->

Shifted Jacobi polynomial `G_n^(p, q)` as a `Poly1d`.

## Details

- `scipy.special.sh_jacobi(n, p, q)`: normalised so the leading coefficient is 1 for an integer degree; `monic` changes nothing and exists for signature parity.

## Examples

### Basic Examples

```ts
shJacobi(1, 3, 2).coeffs; // => [1, -0.5]
```

## See Also

[`evalShJacobi`](../e/evalShJacobi.md).
