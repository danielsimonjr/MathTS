# AppellF2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/appell-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/appell-series.ts)

**Surfaces:** functions export

**Usage**

```ts
AppellF2(a: number, b1: number, b2: number, c1: number, c2: number, x: Scalar, y: Scalar): Scalar
```

**See Also:** [`AppellF1`](AppellF1.md) · [`AppellF3`](AppellF3.md) · [`AppellF4`](AppellF4.md)
<!-- END GENERATED -->

Appell hypergeometric function `F2(a; b1, b2; c1, c2; x, y)`.

## Details

- Mathematica `AppellF2`, DLMF 16.13.2, by the same series-plus-ray-continuation engine as `AppellF1`.
- Parameters are real. `c1` or `c2` a nonpositive integer throws.

## Examples

### Basic Examples

```ts
AppellF2(1, 1, 1, 1, 1, 0.05, 0.05); // => 1.1111111111111103
```

## See Also

[`AppellF1`](AppellF1.md), [`AppellF3`](AppellF3.md).
