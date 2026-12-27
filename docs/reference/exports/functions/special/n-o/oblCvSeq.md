# oblCvSeq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
oblCvSeq(m: number, n: number, c: number): number[]
```

**See Also:** [`oblAng1`](oblAng1.md) · [`oblAng1Cv`](oblAng1Cv.md) · [`oblCv`](oblCv.md) · [`oblRad1`](oblRad1.md) · [`oblRad1Cv`](oblRad1Cv.md) · [`oblRad2`](oblRad2.md) · [`oblRad2Cv`](oblRad2Cv.md) · [`proAng1Cv`](../p/proAng1Cv.md)
<!-- END GENERATED -->

Characteristic values of the oblate functions for the degrees `m..n`.

## Details

- `scipy.special.obl_cv_seq(m, n, c)`: one value per degree from `m` to `n`, in order.

## Examples

### Basic Examples

```ts
oblCvSeq(0, 1, 1)[0]; // => -0.34860239947026905
oblCvSeq(0, 1, 1)[1]; // => 1.393206310448419
```

## See Also

[`oblCv`](oblCv.md), [`proCvSeq`](../p/proCvSeq.md).
