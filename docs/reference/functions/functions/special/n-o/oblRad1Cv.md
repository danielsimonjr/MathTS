# oblRad1Cv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
oblRad1Cv(m: number, n: number, c: number, cv: number, x: number): ValueAndSlope
```

**See Also:** [`oblAng1`](oblAng1.md) · [`oblAng1Cv`](oblAng1Cv.md) · [`oblCv`](oblCv.md) · [`oblCvSeq`](oblCvSeq.md) · [`oblRad1`](oblRad1.md) · [`oblRad2`](oblRad2.md) · [`oblRad2Cv`](oblRad2Cv.md) · [`proAng1Cv`](../p/proAng1Cv.md)
<!-- END GENERATED -->

Oblate radial function of the first kind for a precomputed characteristic value.

## Details

- `scipy.special.obl_rad1_cv(m, n, c, cv, x)`; `cv` must be exactly `oblCv(m, n, c)`.

## Examples

### Basic Examples

```ts
oblRad1Cv(0, 0, 1, oblCv(0, 0, 1), 1)[0]; // => 0.7472999495632598
```

## See Also

[`oblRad1`](oblRad1.md).
