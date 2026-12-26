# ferrersP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal.ts)

**Surfaces:** functions export

**Usage**

```ts
ferrersP(n: number, m: number, x: f64): f64
```

**See Also:** [`proRad1`](../p/proRad1.md) · [`spheroidalAngular`](../s-2/spheroidalAngular.md) · [`spheroidalCharacteristic`](../s-2/spheroidalCharacteristic.md) · [`spheroidalLambda`](../s-2/spheroidalLambda.md) · [`spheroidalRadial`](../s-2/spheroidalRadial.md) · [`spheroidalRadialPrime`](../s-2/spheroidalRadialPrime.md)
<!-- END GENERATED -->

Ferrers (type-3-continued) Legendre function on `x >= 1`.

## Details

- The continuation of the angular spheroidal mode to the radial argument, and at `c = 0` the Legendre function `P_n^m(x)` itself.

## Examples

### Basic Examples

```ts
ferrersP(2, 0, 1.5); // => 2.875
```

## See Also

[`spheroidalRadial`](../s-2/spheroidalRadial.md).
