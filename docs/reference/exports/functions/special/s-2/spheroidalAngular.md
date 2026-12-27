# spheroidalAngular

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal.ts)

**Surfaces:** functions export

**Usage**

```ts
spheroidalAngular(m: number, n: number, c: f64, eta: f64): f64
```

**See Also:** [`ferrersP`](../f-g/ferrersP.md) · [`proRad1`](../p/proRad1.md) · [`spheroidalCharacteristic`](spheroidalCharacteristic.md) · [`spheroidalLambda`](spheroidalLambda.md) · [`spheroidalRadial`](spheroidalRadial.md) · [`spheroidalRadialPrime`](spheroidalRadialPrime.md)
<!-- END GENERATED -->

Prolate angular spheroidal function `S_mn(c, eta)` of the first kind.

## Details

- On `eta` in `[-1, 1]`; as `c -> 0` it tends to the Legendre function `P_n^m(eta)`.

## Examples

### Basic Examples

```ts
spheroidalAngular(0, 0, 1, 0.5); // => 0.9606110837921178
```

## See Also

[`spheroidalRadial`](spheroidalRadial.md).
