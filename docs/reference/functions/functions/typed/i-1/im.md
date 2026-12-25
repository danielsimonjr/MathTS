# im

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/complex.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
im(args_0: number): number
im(args_0: bigint): number
im(args_0: Complex): number
im(args_0: BigNumber): BigNumber
im(args_0: Fraction): Fraction
im(...args: unknown[]): unknown
```

**See Also:** [`ReIm`](../r-1/ReIm.md) · [`arg`](../a-1/arg.md) · [`conj`](../c-3/conj.md) · [`re`](../r-1/re.md) · [`signIm`](../s-1/signIm.md)
<!-- END GENERATED -->

Imaginary part of a complex value; real values give 0.

## Details

- `z` — Number, bigint, `BigNumber`, `Complex`, array, or matrix.

## Examples

### Basic Examples

```ts
im(new Complex(3, 4)); // => 4
im(5); // => 0
```

## See Also

[[`re`](../r-1/re.md)](../r-1/re.md) reads the real part.
