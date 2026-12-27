# oblRad2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/spheroidal-wave.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/spheroidal-wave.ts)

**Surfaces:** functions export

**Usage**

```ts
oblRad2(m: number, n: number, c: number, x: number): ValueAndSlope
```

**See Also:** [`oblAng1`](oblAng1.md) · [`oblAng1Cv`](oblAng1Cv.md) · [`oblCv`](oblCv.md) · [`oblCvSeq`](oblCvSeq.md) · [`oblRad1`](oblRad1.md) · [`oblRad1Cv`](oblRad1Cv.md) · [`oblRad2Cv`](oblRad2Cv.md) · [`proAng1Cv`](../p/proAng1Cv.md)
<!-- END GENERATED -->

Oblate spheroidal radial function of the second kind with its derivative.

## Details

- `scipy.special.obl_rad2(m, n, c, x)`: the irregular solution, the oblate analogue of `y_n`.

## Examples

### Basic Examples

```ts
oblRad2(0, 0, 1, 1)[0]; // => -0.23438727291047
```

## See Also

[`oblRad2Cv`](oblRad2Cv.md).
