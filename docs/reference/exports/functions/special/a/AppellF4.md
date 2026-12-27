# AppellF4

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/appell-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/appell-series.ts)

**Surfaces:** functions export

**Usage**

```ts
AppellF4(a: number, b: number, c1: number, c2: number, x: Scalar, y: Scalar): Scalar
```

**See Also:** [`AppellF1`](AppellF1.md) · [`AppellF2`](AppellF2.md) · [`AppellF3`](AppellF3.md)
<!-- END GENERATED -->

Appell hypergeometric function `F4(a, b; c1, c2; x, y)`.

## Details

- Mathematica `AppellF4`, DLMF 16.13.4. The series converges for `sqrt|x| + sqrt|y| < 1`; elsewhere the ray continuation carries the value. `c1` or `c2` a nonpositive integer throws.

## Examples

### Basic Examples

```ts
AppellF4(1, 1, 1, 1, 0.05, 0.05); // => 1.1180339887498925
```

## See Also

[`AppellF3`](AppellF3.md).
