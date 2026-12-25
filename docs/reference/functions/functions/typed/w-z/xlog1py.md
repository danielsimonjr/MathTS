# xlog1py

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
xlog1py(args_0: number, args_1: number): number
xlog1py(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
xlog1py(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
xlog1py(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
xlog1py(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md)
<!-- END GENERATED -->

`x * ln(1 + y)` with 0 at `x = 0` (SciPy [`xlog1py`](xlog1py.md)).

## Details

- `x`, `y` — Operands; `x = 0` gives 0.

## Examples

### Basic Examples

```ts
xlog1py(2, 3); // => 2.772588722239781
```

## See Also

[[`xlogy`](xlogy.md)](xlogy.md).
