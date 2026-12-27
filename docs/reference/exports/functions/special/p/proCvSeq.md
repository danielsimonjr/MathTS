# proCvSeq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
proCvSeq(m: number, n: number, c: number): number[]
```

**See Also:** [`oblAng1`](../n-o/oblAng1.md) · [`oblAng1Cv`](../n-o/oblAng1Cv.md) · [`oblCv`](../n-o/oblCv.md) · [`oblCvSeq`](../n-o/oblCvSeq.md) · [`oblRad1`](../n-o/oblRad1.md) · [`oblRad1Cv`](../n-o/oblRad1Cv.md) · [`oblRad2`](../n-o/oblRad2.md) · [`oblRad2Cv`](../n-o/oblRad2Cv.md)
<!-- END GENERATED -->

Characteristic values of the prolate spheroidal functions for the degrees `m..n`.

## Details

- `scipy.special.pro_cv_seq(m, n, c)`; at `c = 0` the values are `n(n+1)`.

## Examples

### Basic Examples

```ts
proCvSeq(0, 1, 1)[0]; // => 0.3190000551468927
proCvSeq(0, 1, 1)[1]; // => 2.5930845799771443
```

## See Also

[`spheroidalLambda`](../s-2/spheroidalLambda.md).
