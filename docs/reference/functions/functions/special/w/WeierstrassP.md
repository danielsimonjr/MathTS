# WeierstrassP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/elliptic-extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/elliptic-extended.ts)

**Surfaces:** functions export

**Usage**

```ts
WeierstrassP(z: number, invariants: readonly [number, number]): number
WeierstrassP(z: number, g2: number, g3: number): number
WeierstrassP(z: Complex, invariants: readonly [number, number]): Complex
WeierstrassP(z: Complex, g2: number, g3: number): Complex
WeierstrassP(z: number | Complex, g2OrPair: number | readonly [number, number], g3Opt?: number): number | Complex
```

**See Also:** [`ArithmeticGeometricMean`](../a/ArithmeticGeometricMean.md) · [`EllipticTheta`](../e/EllipticTheta.md) · [`InverseWeierstrassP`](../i-1/InverseWeierstrassP.md) · [`agm`](../a/agm.md)
<!-- END GENERATED -->

Weierstrass elliptic function `P(z | g2, g3)`.

## Details

- Invariants `(g2, g3)` may be positive, negative or have a zero discriminant; the implementation switches between Jacobi elliptic functions and Carlson `RF` with an incomplete first kind (DLMF chapter 23). Real arguments give a number, complex ones a `Complex`.

## Examples

### Basic Examples

```ts
WeierstrassP(1.5, 1, 0); // => 0.5668205194485405
```

### Scope

```ts
WeierstrassP(1, 2, 3); // => 1.2144337093687325
```

## See Also

[`InverseWeierstrassP`](../i-1/InverseWeierstrassP.md), [`WeierstrassZeta`](WeierstrassZeta.md).
