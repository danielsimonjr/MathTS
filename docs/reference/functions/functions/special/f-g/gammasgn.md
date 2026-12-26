# gammasgn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
gammasgn(x: number): number
gammasgn(x: number | Float64Array<ArrayBufferLike>): Float64Array
gammasgn(x: RealUfuncArg): number[]
```

**See Also:** [`boxcox1p`](../b/boxcox1p.md) · [`boxcoxTransform`](../b/boxcoxTransform.md) · [`cosdg`](../c/cosdg.md) · [`cosm1`](../c/cosm1.md) · [`cotdg`](../c/cotdg.md) · [`ellipkm1`](../e/ellipkm1.md) · [`exp10`](../e/exp10.md) · [`exprel`](../e/exprel.md)
<!-- END GENERATED -->

Sign of the gamma function: `1` or `-1`, NaN at the negative integers.

## Details

- The gamma function changes sign in each interval between the nonpositive integers: the sign is `1` on `x > 0` and on `(-2, -1)`, `(-4, -3)`, ... , and `-1` on the intervals between them.
- At the poles (the nonpositive integers) the gamma function has no sign, so the result is `NaN`.
- `gammasgn(0)` is `1` and `gammasgn(-0)` is `-1`, the signs of the one-sided limits.

## Examples

### Basic Examples

```ts
gammasgn(-0.5); // => -1
gammasgn(-1.5); // => 1
gammasgn(-1); // => NaN
gammasgn(0); // => 1
gammasgn(-0); // => -1
```

## See Also

[`gamma`](../../../statistics/api-bindings/b-s/gamma.md) evaluates the full gamma function.
