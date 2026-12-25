# AppellF1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/appell-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/appell-series.ts)

**Surfaces:** functions export

**Usage**

```ts
AppellF1(a: number, b1: number, b2: number, c: number, x: Scalar, y: Scalar): Scalar
```

**See Also:** [`AppellF2`](AppellF2.md) · [`AppellF3`](AppellF3.md) · [`AppellF4`](AppellF4.md)
<!-- END GENERATED -->

Appell hypergeometric function `F1(a; b1, b2; c; x, y)` of two variables.

## Details

- DLMF chapter 16 (Mathematica `AppellF1`). Near the origin the double series is summed; outside it is continued along the ray `t (x, y)`, `0 < t <= 1`, by solving the linear differential system that the partial differential equations of DLMF 16.14 give.
- The parameters are real. Singular arguments of the continuation are passed below the real axis.

## Examples

### Basic Examples

```ts
AppellF1(1, 1, 1, 1, 0.2, 0.3); // => 1.785714285714283
```

## See Also

[`AppellF2`](AppellF2.md), [`AppellF3`](AppellF3.md).
