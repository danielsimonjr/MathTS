# arg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/complex.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
arg(args_0: number): number
arg(args_0: bigint): number
arg(args_0: Complex): number
arg(args_0: BigNumber): BigNumber
arg(...args: unknown[]): unknown
```

**See Also:** [`ReIm`](../r-1/ReIm.md) · [`conj`](../c-3/conj.md) · [`im`](../i-1/im.md) · [`re`](../r-1/re.md) · [`signIm`](../s-1/signIm.md)
<!-- END GENERATED -->

Phase angle of a number or complex value (`Math.atan2(im, re)`).

## Details

- `z` — Number, bigint, `BigNumber`, `Complex`, or array.
- A real number gives `0` when positive, `Math.PI` when negative, `0` for zero, `NaN` for `NaN`.

## Examples

### Basic Examples

```ts
arg(1); // => 0
arg(-1); // => 3.141592653589793
arg(new Complex(1, 1)); // => 0.7853981633974483
```

## See Also

[`ReIm`](../r-1/ReIm.md) splits a value into its parts.
