# AppellF3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/appell-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/appell-series.ts)

**Surfaces:** functions export

**Usage**

```ts
AppellF3(a1: number, a2: number, b1: number, b2: number, c: number, x: Scalar, y: Scalar): Scalar
```

**See Also:** [`AppellF1`](AppellF1.md) · [`AppellF2`](AppellF2.md) · [`AppellF4`](AppellF4.md)
<!-- END GENERATED -->

Appell hypergeometric function `F3(a1, a2; b1, b2; c; x, y)`.

## Details

- Mathematica `AppellF3`, DLMF 16.13.3. The series converges for `|x|, |y| < 1`; elsewhere the analytic continuation runs along the ray from the origin, below the real axis past a singular point.
- `c = 0, -1, ...` throws.

## Examples

### Basic Examples

```ts
AppellF3(1, 1, 1, 1, 1, 0.2, 0.3); // => 1.7219036068522986
```

## See Also

[`AppellF2`](AppellF2.md), [`AppellF4`](AppellF4.md).
