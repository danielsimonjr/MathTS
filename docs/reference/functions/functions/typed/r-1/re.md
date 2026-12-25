# re

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/complex.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
re(args_0: number): number
re(args_0: bigint): bigint
re(args_0: Complex): number
re(args_0: BigNumber): BigNumber
re(args_0: Fraction): Fraction
re(...args: unknown[]): unknown
```

**See Also:** [`ReIm`](ReIm.md) · [`arg`](../a-1/arg.md) · [`conj`](../c-3/conj.md) · [`im`](../i-1/im.md) · [`signIm`](../s-1/signIm.md)
<!-- END GENERATED -->

Real part of a complex value; real values return unchanged.

## Details

- `z` — Number, bigint, `BigNumber`, `Complex`, array, or matrix.

## Examples

### Basic Examples

```ts
re(new Complex(3, 4)); // => 3
re(5); // => 5
```

## See Also

[[`im`](../i-1/im.md)](../i-1/im.md) reads the imaginary part.
