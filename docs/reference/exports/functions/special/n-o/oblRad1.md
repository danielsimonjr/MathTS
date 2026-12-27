# oblRad1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
oblRad1(m: number, n: number, c: number, x: number): ValueAndSlope
```

**See Also:** [`oblAng1`](oblAng1.md) · [`oblAng1Cv`](oblAng1Cv.md) · [`oblCv`](oblCv.md) · [`oblCvSeq`](oblCvSeq.md) · [`oblRad1Cv`](oblRad1Cv.md) · [`oblRad2`](oblRad2.md) · [`oblRad2Cv`](oblRad2Cv.md) · [`proAng1Cv`](../p/proAng1Cv.md)
<!-- END GENERATED -->

Oblate spheroidal radial function of the first kind with its derivative.

## Details

- `scipy.special.obl_rad1(m, n, c, x)` returns `[R1(-ic, ix), dR1/dx]` for `x >= 0`.

## Examples

### Basic Examples

```ts
oblRad1(0, 0, 1, 1)[0]; // => 0.7472999495632598
```

### Properties and Relations

```ts
oblRad1Cv(0, 0, 1, oblCv(0, 0, 1), 1)[0]; // => 0.7472999495632598
```

## See Also

[`oblRad2`](oblRad2.md), [`proRad1`](../p/proRad1.md).
