# ssinint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ssinint(args_0: number): number
ssinint(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ssinint(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md)
<!-- END GENERATED -->

Shifted sine integral `Si(x) - pi/2` (MATLAB [`ssinint`](ssinint.md)).

## Details

- `x` — Real argument; large `x >= 30` evaluates the contour tail directly, without subtracting `pi` from a rounded `Si`.

## Examples

### Basic Examples

```ts
ssinint(1); // => -0.6247132564277136
```

## See Also

[`sinIntegral`](sinIntegral.md) is the unshifted `Si`.
