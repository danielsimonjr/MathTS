# airye

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
airye(args_0: number): [number, number, number, number]
airye(args_0: bigint): [number, number, number, number]
airye(args_0: Complex): [Complex, Complex, Complex, Complex]
airye(args_0: BigNumber): [number, number, number, number]
airye(args_0: Fraction): [number, number, number, number]
airye(...args: unknown[]): [number, number, number, number] | [Complex, Complex, Complex, Complex]
```

**See Also:** [`airy`](airy.md) · [`airyAi`](airyAi.md) · [`airyAiPrime`](airyAiPrime.md) · [`airyBi`](airyBi.md) · [`airyBiPrime`](airyBiPrime.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md) · [`fresnelC`](../f-1/fresnelC.md)
<!-- END GENERATED -->

Exponentially scaled Airy functions `[e^(2/3 x^1.5) Ai, ..., e^(-(...) ) Bi', ...]` (SciPy [`airye`](airye.md)).

## Details

- `x` — Real argument; the scaling keeps large positive arguments finite.
- Returns the four-value list of scaled `Ai`, `Ai'`, `Bi`, `Bi'`.

## Examples

### Basic Examples

```ts
airye(1).length; // => 4
```

## See Also

[[`airy`](airy.md)](airy.md).
