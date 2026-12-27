# oblAng1Cv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
oblAng1Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope
```

**See Also:** [`oblAng1`](oblAng1.md) · [`oblCv`](oblCv.md) · [`oblCvSeq`](oblCvSeq.md) · [`oblRad1`](oblRad1.md) · [`oblRad1Cv`](oblRad1Cv.md) · [`oblRad2`](oblRad2.md) · [`oblRad2Cv`](oblRad2Cv.md) · [`proAng1Cv`](../p/proAng1Cv.md)
<!-- END GENERATED -->

Oblate angular function of the first kind for a precomputed characteristic value.

## Details

- `scipy.special.obl_ang1_cv(m, n, c, cv, x)`: the same value as `oblAng1` without recomputing the eigenvalue; `cv` must be exactly `oblCv(m, n, c)`.

## Examples

### Basic Examples

```ts
oblAng1Cv(0, 0, 1, oblCv(0, 0, 1), 0.5)[0]; // => 1.044133696954228
```

## See Also

[`oblAng1`](oblAng1.md).
