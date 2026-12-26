# spheroidalRadialPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal.ts)

**Surfaces:** functions export

**Usage**

```ts
spheroidalRadialPrime(m: number, n: number, c: f64, xi: f64): f64
```

**See Also:** [`ferrersP`](../f-g/ferrersP.md) · [`proRad1`](../p/proRad1.md) · [`spheroidalAngular`](spheroidalAngular.md) · [`spheroidalCharacteristic`](spheroidalCharacteristic.md) · [`spheroidalLambda`](spheroidalLambda.md) · [`spheroidalRadial`](spheroidalRadial.md)
<!-- END GENERATED -->

Derivative of the radial spheroidal continuation `spheroidalRadial`.

## Details

- Computed from the same mode expansion as the value.

## Examples

### Basic Examples

```ts
spheroidalRadialPrime(0, 0, 1, 1.5); // => -0.38094222072181955
```

## See Also

[`spheroidalRadial`](spheroidalRadial.md).
