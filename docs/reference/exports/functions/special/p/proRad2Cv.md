# proRad2Cv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
proRad2Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope
```

**See Also:** [`oblAng1`](../n-o/oblAng1.md) · [`oblAng1Cv`](../n-o/oblAng1Cv.md) · [`oblCv`](../n-o/oblCv.md) · [`oblCvSeq`](../n-o/oblCvSeq.md) · [`oblRad1`](../n-o/oblRad1.md) · [`oblRad1Cv`](../n-o/oblRad1Cv.md) · [`oblRad2`](../n-o/oblRad2.md) · [`oblRad2Cv`](../n-o/oblRad2Cv.md)
<!-- END GENERATED -->

Prolate radial function of the second kind for a precomputed characteristic value.

## Details

- `scipy.special.pro_rad2_cv(m, n, c, cv, x)`.

## Examples

### Basic Examples

```ts
proRad2Cv(0, 0, 1, spheroidalLambda(0, 0, 1), 2)[0]; // => 0.13356117654632765
```

## See Also

[`proRad2`](proRad2.md).
