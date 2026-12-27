# besselJ1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselJ1(args_0: number): number
besselJ1(args_0: bigint): number
besselJ1(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselJ1(args_0: Complex): Complex
besselJ1(args_0: Fraction): number
besselJ1(args_0: BigNumber): number
besselJ1(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md) · [`besselY`](besselY.md)
<!-- END GENERATED -->

Bessel `J_1(x)`.

## Details

- The order-one function is odd and vanishes at the origin. Its negative equals the derivative of the order-zero Bessel function.

## Examples

### Basic Examples

```ts
besselJ1(1); // => 0.44005058574493355
```

### Properties and Relations

Reflecting the argument reverses the sign.

```ts
besselJ1(0); // => 0
besselJ1(-1) + besselJ1(1); // => 0
```

## See Also

[`besselJ0`](besselJ0.md).
