# spheroidalRadial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal.ts)

**Surfaces:** functions export

**Usage**

```ts
spheroidalRadial(m: number, n: number, c: f64, xi: f64): f64
```

**See Also:** [`ferrersP`](../f-g/ferrersP.md) · [`proRad1`](../p/proRad1.md) · [`spheroidalAngular`](spheroidalAngular.md) · [`spheroidalCharacteristic`](spheroidalCharacteristic.md) · [`spheroidalLambda`](spheroidalLambda.md) · [`spheroidalRadialPrime`](spheroidalRadialPrime.md)
<!-- END GENERATED -->

Continuation of the angular function `S_mn(c, x)` to `x >= 1`, satisfying the radial equation.

## Details

- `(x^2 - 1)^(m/2)` in the place of `(1 - x^2)^(m/2)`, same scale as `spheroidalAngular`; `c = 0` gives the Legendre function `P_n^m(x)`.

## Examples

### Basic Examples

```ts
spheroidalRadial(0, 0, 1, 1.5); // => 0.6786954773816843
```

### Scope

```ts
spheroidalRadialPrime(0, 0, 1, 1.5); // => -0.38094222072181955
```

## See Also

[`spheroidalAngular`](spheroidalAngular.md), [`proRad1`](../p/proRad1.md).
