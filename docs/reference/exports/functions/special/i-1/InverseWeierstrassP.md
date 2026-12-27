# InverseWeierstrassP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/elliptic-extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/elliptic-extended.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseWeierstrassP(p: number | Complex, invariants: readonly [number, number]): number | Complex
InverseWeierstrassP(p: number | Complex, g2: number, g3: number): number | Complex
InverseWeierstrassP(p: number | Complex, g2OrPair: number | readonly [number, number], g3Opt?: number): number | Complex
```

**See Also:** [`ArithmeticGeometricMean`](../a/ArithmeticGeometricMean.md) · [`EllipticTheta`](../e/EllipticTheta.md) · [`WeierstrassP`](../w/WeierstrassP.md) · [`agm`](../a/agm.md)
<!-- END GENERATED -->

The `z` with `WeierstrassP(z | g2, g3) = x`.

## Details

- Wolfram `InverseWeierstrassP`. The branch is the one through the real half-period for real input on the upper sheet. A different discriminant sign picks a different method (Carlson `RF` or incomplete `F`).

## Examples

### Basic Examples

```ts
InverseWeierstrassP(1.4999999999999991, 1, 0); // => 0.8260178762492453
```

### Properties and Relations

```ts
WeierstrassP(InverseWeierstrassP(1.4999999999999991, 1, 0), 1, 0); // => 1.4999999999999991
```

## See Also

[`WeierstrassP`](../w/WeierstrassP.md).
