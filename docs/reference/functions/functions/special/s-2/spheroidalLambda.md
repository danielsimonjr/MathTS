# spheroidalLambda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal.ts)

**Surfaces:** functions export

**Usage**

```ts
spheroidalLambda(m: number, n: number, c: f64): f64
```

**See Also:** [`ferrersP`](../f-g/ferrersP.md) · [`proRad1`](../p/proRad1.md) · [`spheroidalAngular`](spheroidalAngular.md) · [`spheroidalCharacteristic`](spheroidalCharacteristic.md) · [`spheroidalRadial`](spheroidalRadial.md) · [`spheroidalRadialPrime`](spheroidalRadialPrime.md)
<!-- END GENERATED -->

Angular characteristic value `lambda_mn(c)` of the prolate spheroidal equation.

## Details

- `lambda_mn(0) = n(n+1)`; `spheroidalCharacteristic` is the same function under the DLMF name.

## Examples

### Basic Examples

```ts
spheroidalLambda(0, 0, 1); // => 0.31900005514689267
```

## See Also

[`spheroidalCharacteristic`](spheroidalCharacteristic.md), [`proCvSeq`](../p/proCvSeq.md).
