# conj

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/complex.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
conj(args_0: number): number
conj(args_0: bigint): bigint
conj(args_0: Complex): Complex
conj(args_0: BigNumber): BigNumber
conj(...args: unknown[]): unknown
```

**See Also:** [`ReIm`](../r-1/ReIm.md) · [`arg`](../a-1/arg.md) · [`im`](../i-1/im.md) · [`re`](../r-1/re.md) · [`signIm`](../s-1/signIm.md)
<!-- END GENERATED -->

Complex conjugate: `a + bi` becomes `a - bi`; real values return as-is.

## Details

- `z` — Number, bigint, `BigNumber`, `Complex`, `Unit`, array, or matrix.
- Arrays and matrices map element-wise; a `Matrix` result is a `Matrix`.

## Examples

### Basic Examples

```ts
conj(new Complex(3, 4)).im; // => -4
conj(5); // => 5
```

## See Also

[[`re`](../r-1/re.md)](../r-1/re.md) and [[`im`](../i-1/im.md)](../i-1/im.md) read the parts.
