# oblCv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
oblCv(m: number, n: number, c: number): number
```

**See Also:** [`oblAng1`](oblAng1.md) · [`oblAng1Cv`](oblAng1Cv.md) · [`oblCvSeq`](oblCvSeq.md) · [`oblRad1`](oblRad1.md) · [`oblRad1Cv`](oblRad1Cv.md) · [`oblRad2`](oblRad2.md) · [`oblRad2Cv`](oblRad2Cv.md) · [`proAng1Cv`](../p/proAng1Cv.md)
<!-- END GENERATED -->

Characteristic value of the oblate spheroidal angular equation.

## Details

- `scipy.special.obl_cv(m, n, c)`: the eigenvalue `lambda` of the oblate angular equation for order `m`, degree `n` and spheroidal parameter `c`. At `c = 0` it is `n(n+1)`.

## Examples

### Basic Examples

```ts
oblCv(0, 0, 1); // => -0.34860239947026905
```

## See Also

[`oblCvSeq`](oblCvSeq.md), [`spheroidalLambda`](../s-2/spheroidalLambda.md).
