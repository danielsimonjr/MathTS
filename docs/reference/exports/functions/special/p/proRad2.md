# proRad2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
proRad2(m: number, n: number, c: number, x: number): ValueAndSlope
```

**See Also:** [`oblAng1`](../n-o/oblAng1.md) · [`oblAng1Cv`](../n-o/oblAng1Cv.md) · [`oblCv`](../n-o/oblCv.md) · [`oblCvSeq`](../n-o/oblCvSeq.md) · [`oblRad1`](../n-o/oblRad1.md) · [`oblRad1Cv`](../n-o/oblRad1Cv.md) · [`oblRad2`](../n-o/oblRad2.md) · [`oblRad2Cv`](../n-o/oblRad2Cv.md)
<!-- END GENERATED -->

Prolate spheroidal radial function of the second kind with its derivative.

## Details

- `scipy.special.pro_rad2(m, n, c, xi)` for `xi >= 1`; the function is singular at 1, with the value `[-Infinity, Infinity]` there.

## Examples

### Basic Examples

```ts
proRad2(0, 0, 1, 2)[0]; // => 0.13356117654632765
```

## See Also

[`proRad1`](proRad1.md).
