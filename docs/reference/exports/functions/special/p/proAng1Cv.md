# proAng1Cv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
proAng1Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope
```

**See Also:** [`oblAng1`](../n-o/oblAng1.md) · [`oblAng1Cv`](../n-o/oblAng1Cv.md) · [`oblCv`](../n-o/oblCv.md) · [`oblCvSeq`](../n-o/oblCvSeq.md) · [`oblRad1`](../n-o/oblRad1.md) · [`oblRad1Cv`](../n-o/oblRad1Cv.md) · [`oblRad2`](../n-o/oblRad2.md) · [`oblRad2Cv`](../n-o/oblRad2Cv.md)
<!-- END GENERATED -->

Prolate angular function of the first kind for a precomputed characteristic value.

## Details

- `scipy.special.pro_ang1_cv(m, n, c, cv, x)`; `cv` must be exactly `spheroidalLambda(m, n, c)`.

## Examples

### Basic Examples

```ts
proAng1Cv(0, 0, 1, spheroidalLambda(0, 0, 1), 0.5)[0]; // => 0.9606110837921173
```

## See Also

[`spheroidalAngular`](../s-2/spheroidalAngular.md).
