# wrightBessel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
wrightBessel(a: number, b: number, x: number): number
wrightBessel(a: number | Float64Array<ArrayBufferLike>, b: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
wrightBessel(a: BroadcastArg, b: BroadcastArg, x: BroadcastArg): number[]
```

**See Also:** [`SphericalHankelH1`](../s-1/SphericalHankelH1.md) · [`SphericalHankelH2`](../s-1/SphericalHankelH2.md) · [`y0Zeros`](../y-z/y0Zeros.md) · [`y1Zeros`](../y-z/y1Zeros.md) · [`y1pZeros`](../y-z/y1pZeros.md) · [`ynZeros`](../y-z/ynZeros.md) · [`ynpZeros`](../y-z/ynpZeros.md) · [`yvp`](../y-z/yvp.md)
<!-- END GENERATED -->

Wright's generalized Bessel function `Phi(a, b; x) = sum_k x^k / (k! Gamma(a k + b))`.

## Details

- This is `scipy.special.wright_bessel`, for real `a >= 0`, `b >= 0`, `x >= 0`; a negative argument gives `NaN`.
- All terms are non-negative, so the sum is well conditioned: it starts at the largest term, found by bisection on the ratio of neighbouring terms, and runs outwards in both directions.
- `x = 0` gives `1/Gamma(b)`; `a = 0` gives `exp(x)/Gamma(b)`; a value past the largest double gives `Infinity`.
- The identity `Phi(1, v+1; x^2/4) = (2/x)^v I_v(x)` ties the function to the modified Bessel `I`.
- Each argument may be a flat vector; the shapes broadcast.

## Examples

### Basic Examples

```ts
wrightBessel(1, 1, 1); // => 2.279585302336068
wrightBessel(0, 2, 3); // => 20.085536923187668
```

### Properties and Relations

```ts
wrightBessel(0, 2, 3) === Math.exp(3) / 1; // => true
```

## See Also

[`logWrightBessel`](../l/logWrightBessel.md) returns the logarithm of the same series.
