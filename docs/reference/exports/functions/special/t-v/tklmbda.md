# tklmbda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/smirnov-tukey-student.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/smirnov-tukey-student.ts)

**Surfaces:** functions export

**Usage**

```ts
tklmbda(x: number, lambda: number): number
tklmbda(x: number | Float64Array<ArrayBufferLike>, lambda: number | Float64Array<ArrayBufferLike>): Float64Array
tklmbda(x: BroadcastArg, lambda: BroadcastArg): number[]
```

**See Also:** [`smirnov`](../s-2/smirnov.md) · [`smirnovi`](../s-2/smirnovi.md) · [`stdtridf`](../s-2/stdtridf.md)
<!-- END GENERATED -->

Cumulative distribution function of the Tukey lambda distribution.

## Details

- `scipy.special.tklmbda(x, lambda)`: the inverse of the quantile function `(p^lambda - (1-p)^lambda)/lambda` (`ln(p/(1-p))` at `lambda = 0`). For `lambda > 0` the support is `[-1/lambda, 1/lambda]`.

## Examples

### Basic Examples

```ts
tklmbda(0.5, 1); // => 0.75
```

## See Also

[`tukeyLambdaDist`](../../../statistics/families/t-v/tukeyLambdaDist.md) constructs the distribution from its quantile function.
