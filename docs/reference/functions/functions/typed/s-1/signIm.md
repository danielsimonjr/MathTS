# signIm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/complex.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
signIm(args_0: number): number
signIm(args_0: bigint): number
signIm(args_0: Complex): number
signIm(args_0: BigNumber): number
signIm(args_0: Fraction): number
signIm(...args: unknown[]): unknown
```

**See Also:** [`ReIm`](../r-1/ReIm.md) · [`arg`](../a-1/arg.md) · [`conj`](../c-3/conj.md) · [`im`](../i-1/im.md) · [`re`](../r-1/re.md)
<!-- END GENERATED -->

MATLAB `signIm`: the sign of the imaginary part, or `-sign(re)` for real values.

## Details

- `z` — `Complex` or real input.
- `Im(z) != 0` gives `sign(Im(z))`; a real positive value gives `-1`, a real negative gives `1`, real zero gives `0`, and `NaN` propagates.

## Examples

### Basic Examples

```ts
signIm(new Complex(1, 2)); // => 1
signIm(3); // => -1
signIm(-3); // => 1
signIm(0); // => 0
```

## See Also

[[`arg`](../a-1/arg.md)](../a-1/arg.md) gives the phase angle.
