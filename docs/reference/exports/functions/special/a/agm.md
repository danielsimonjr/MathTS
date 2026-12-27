# agm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/elliptic-extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/elliptic-extended.ts)

**Surfaces:** functions export

**Usage**

```ts
agm(a: number, b: number): number
agm(a: Complex, b: number | Complex): Complex
agm(a: number, b: Complex): Complex
agm(a: number | Complex, b: number | Complex): number | Complex
```

**See Also:** [`ArithmeticGeometricMean`](ArithmeticGeometricMean.md) · [`EllipticTheta`](../e/EllipticTheta.md) · [`InverseWeierstrassP`](../i-1/InverseWeierstrassP.md) · [`WeierstrassP`](../w/WeierstrassP.md)
<!-- END GENERATED -->

Arithmetic-geometric mean `agm(a, b)`.

## Details

- The limit of halving `(a, b)` into `(mean, geometric mean)` (Mathematica `ArithmeticGeometricMean`; the same function as that page). Non-negative reals give a number; any complex input gives a `Complex` with the right-branch square-root choice (DLMF 19.8.1).
- Real inputs of the same sign scale: `agm(-a, -b) = -agm(a, b)`; opposite-sign real inputs give `NaN`.
- Converges quadratically; the complex branch uses Bulirsch-style sign selection to stay on the branch.

## Examples

### Basic Examples

```ts
agm(1, 2); // => 1.4567910310469068
ArithmeticGeometricMean(1, 2); // => 1.4567910310469068
```

### Scope

```ts
agm(1, new Complex(0, 1)).re; // => 0.5990701173677961
```

## See Also

[`ellipkm1`](../e/ellipkm1.md).
