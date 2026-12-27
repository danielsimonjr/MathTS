# spheroidalCharacteristic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal.ts)

**Surfaces:** functions export

**Usage**

```ts
spheroidalCharacteristic(m: number, n: number, c: f64): f64
```

**See Also:** [`ferrersP`](../f-g/ferrersP.md) · [`proRad1`](../p/proRad1.md) · [`spheroidalAngular`](spheroidalAngular.md) · [`spheroidalLambda`](spheroidalLambda.md) · [`spheroidalRadial`](spheroidalRadial.md) · [`spheroidalRadialPrime`](spheroidalRadialPrime.md)
<!-- END GENERATED -->

Alias of `spheroidalLambda` matching the DLMF notation.

## Details

- `lambda_mn(c)` for the prolate spheroidal equation.

## Examples

### Basic Examples

```ts
spheroidalCharacteristic(0, 0, 1); // => 0.31900005514689267
```

## See Also

[`spheroidalLambda`](spheroidalLambda.md).
