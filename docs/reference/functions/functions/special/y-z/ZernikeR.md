# ZernikeR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/shifted-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/shifted-orthopoly.ts)

**Surfaces:** functions export

**Usage**

```ts
ZernikeR(n: number, m: number, r: number): number
ZernikeR(n: number | Float64Array<ArrayBufferLike>, m: number | Float64Array<ArrayBufferLike>, r: number | Float64Array<ArrayBufferLike>): Float64Array
ZernikeR(n: BroadcastArg, m: BroadcastArg, r: BroadcastArg): number[]
```

**See Also:** [`shChebyt`](../s-1/shChebyt.md) · [`shChebyu`](../s-1/shChebyu.md) · [`shJacobi`](../s-1/shJacobi.md) · [`shLegendre`](../s-1/shLegendre.md)
<!-- END GENERATED -->

Radial Zernike polynomial `R_n^m(r)`, normalised to `R_n^m(1) = 1`.

## Details

- Wolfram `ZernikeR[n, m, r]`: `r^m P_((n-m)/2)^(0, m)(2 r^2 - 1)`. It is `0` when `n - |m|` is negative or odd, and the polynomials are orthogonal on the unit disk with `integral_0^1 R^2 r dr = 1/(2n + 2)`.
- Each argument may be a flat vector.

## Examples

### Basic Examples

```ts
ZernikeR(2, 0, 0.5); // => -0.5
ZernikeR(2, 2, 0.5); // => 0.25
```

## See Also

[`jacobiP`](../j/jacobiP.md) evaluates the Jacobi polynomial in the radial formula.
