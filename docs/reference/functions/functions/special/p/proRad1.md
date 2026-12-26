# proRad1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal.ts)

**Surfaces:** functions export

**Usage**

```ts
proRad1(m: number, n: number, c: f64, xi: f64): [f64, f64]
```

**See Also:** [`ferrersP`](../f-g/ferrersP.md) · [`spheroidalAngular`](../s-2/spheroidalAngular.md) · [`spheroidalCharacteristic`](../s-2/spheroidalCharacteristic.md) · [`spheroidalLambda`](../s-2/spheroidalLambda.md) · [`spheroidalRadial`](../s-2/spheroidalRadial.md) · [`spheroidalRadialPrime`](../s-2/spheroidalRadialPrime.md)
<!-- END GENERATED -->

Prolate spheroidal radial function of the first kind with its derivative.

## Details

- `scipy.special.pro_rad1(m, n, c, xi)` returns `[R1, dR1/dx]` for `xi >= 1`.

## Examples

### Basic Examples

```ts
proRad1(0, 0, 1, 1.5)[0]; // => 0.7589013136491579
```

### Scope

```ts
proRad1Cv(0, 0, 1, spheroidalLambda(0, 0, 1), 1)[0]; // => 0.9483719511961998
```

## See Also

[`proRad2`](proRad2.md), [`proRad1Cv`](proRad1Cv.md).
