# ReIm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/complex.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ReIm(args_0: number): [number, number]
ReIm(args_0: bigint): [bigint, number]
ReIm(args_0: Complex): [number, number]
ReIm(args_0: BigNumber): [BigNumber, BigNumber]
ReIm(args_0: Fraction): [Fraction, Fraction]
ReIm(...args: unknown[]): unknown
```

**See Also:** [`arg`](../a-1/arg.md) · [`conj`](../c-3/conj.md) · [`im`](../i-1/im.md) · [`re`](re.md) · [`signIm`](../s-1/signIm.md)
<!-- END GENERATED -->

Pair `[re(z), im(z)]` of real and imaginary parts (Mathematica `ReIm`).

## Details

- `z` — Number, `Complex`, array, or matrix; arrays map to pairs per leaf.

## Examples

### Basic Examples

```ts
ReIm(new Complex(3, 4)); // => [3, 4]
ReIm(5); // => [5, 0]
```

## See Also

[[`re`](re.md)](re.md) and [[`im`](../i-1/im.md)](../i-1/im.md) read one part each.
