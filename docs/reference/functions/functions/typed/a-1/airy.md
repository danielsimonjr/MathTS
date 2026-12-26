# airy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
airy(args_0: number): [number, number, number, number]
airy(args_0: bigint): [number, number, number, number]
airy(args_0: Complex): [Complex, Complex, Complex, Complex]
airy(args_0: Fraction): [number, number, number, number]
airy(args_0: BigNumber): [number, number, number, number]
airy(...args: unknown[]): [number, number, number, number] | [Complex, Complex, Complex, Complex]
```

**See Also:** [`airyAi`](airyAi.md) · [`airyAiPrime`](airyAiPrime.md) · [`airyBi`](airyBi.md) · [`airyBiPrime`](airyBiPrime.md) · [`airye`](airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md) · [`fresnelC`](../f-1/fresnelC.md)
<!-- END GENERATED -->

Evaluate the two Airy functions and their first derivatives together.

## Details

- For a real argument `x`, the result is `[Ai(x), Ai′(x), Bi(x), Bi′(x)]`. The first and third entries are independent solutions of `y″ = x y`.

## Examples

### Basic Examples

```ts
airy(0).length; // => 4
airy(0)[0]; // => 0.3550280538878172
```

### Properties and Relations

The Wronskian of the two solutions is constant and equals `1/π`.

```ts
const [ai, dai, bi, dbi] = airy(0);
ai * dbi - dai * bi; // => 0.3183098861837907
```

## See Also

[`airyAi`](airyAi.md), [`airyBi`](airyBi.md), [`DAi`](../d-1/DAi.md), [`DBi`](../d-1/DBi.md).
