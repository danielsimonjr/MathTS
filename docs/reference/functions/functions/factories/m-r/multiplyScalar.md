# multiplyScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
multiplyScalar(number, number)
multiplyScalar(Complex, Complex)
multiplyScalar(BigNumber, BigNumber)
multiplyScalar(bigint, bigint)
multiplyScalar(Fraction, Fraction)
multiplyScalar(number, Unit)
multiplyScalar(Fraction, Unit)
multiplyScalar(BigNumber, Unit)
multiplyScalar(Complex, Unit)
multiplyScalar(Unit, number)
multiplyScalar(Unit, Fraction)
multiplyScalar(Unit, BigNumber)
multiplyScalar(Unit, Complex)
multiplyScalar(Unit, Unit)
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Multiply two scalar values with typed dispatch over the numeric types.

## Details

- The signatures cover `number`, `bigint`, `Complex`, `Fraction`, `BigNumber` and `Unit`, so a complex pair multiplies through the complex rule and a unit through its scaling.
- Collections are not dispatched; the element-wise product of arrays belongs to [`dotMultiply`](../d-h/dotMultiply.md).
- The scalar decomposition factories bind this as their `multiply` dependency.

## Examples

### Basic Examples

```ts
multiplyScalar(3, 4); // => 12
multiplyScalar(complex(1, 2), 2).toString(); // => "2 + 4i"
```

## See Also

[`addScalar`](../a-c/addScalar.md) and [`subtractScalar`](../s-t/subtractScalar.md) complete the scalar trio, and [`dotMultiply`](../d-h/dotMultiply.md) is the array twin.
