# oblAng1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
oblAng1(m: number, n: number, c: number, x: number): ValueAndSlope
```

**See Also:** [`oblAng1Cv`](oblAng1Cv.md) · [`oblCv`](oblCv.md) · [`oblCvSeq`](oblCvSeq.md) · [`oblRad1`](oblRad1.md) · [`oblRad1Cv`](oblRad1Cv.md) · [`oblRad2`](oblRad2.md) · [`oblRad2Cv`](oblRad2Cv.md) · [`proAng1Cv`](../p/proAng1Cv.md)
<!-- END GENERATED -->

Oblate spheroidal angular function of the first kind with its derivative.

## Details

- `scipy.special.obl_ang1(m, n, c, x)` returns `[S_mn(-ic, x), S'_mn(-ic, x)]` on `x` in `[-1, 1]`, in the Flammer normalisation.

## Examples

### Basic Examples

```ts
oblAng1(0, 0, 1, 0.5)[0]; // => 1.044133696954228
```

### Scope

```ts
oblAng1Cv(0, 0, 1, oblCv(0, 0, 1), 0.5)[0]; // => 1.044133696954228
```

## See Also

[`oblAng1Cv`](oblAng1Cv.md), [`oblRad1`](oblRad1.md).
