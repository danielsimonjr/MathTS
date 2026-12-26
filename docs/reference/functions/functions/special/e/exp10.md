# exp10

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
exp10(x: number): number
exp10(x: number | Float64Array<ArrayBufferLike>): Float64Array
exp10(x: RealUfuncArg): number[]
```

**See Also:** [`boxcox1p`](../b/boxcox1p.md) · [`boxcoxTransform`](../b/boxcoxTransform.md) · [`cosdg`](../c/cosdg.md) · [`cosm1`](../c/cosm1.md) · [`cotdg`](../c/cotdg.md) · [`ellipkm1`](ellipkm1.md) · [`exprel`](exprel.md) · [`factorialk`](../f-g/factorialk.md)
<!-- END GENERATED -->

Base-10 exponential `10^x`.

## Details

- Exactly `Math.pow(10, x)`; the SciPy `special.exp10` name.
- Accepts a number, a number array or a `Float64Array`.

## Examples

### Basic Examples

```ts
exp10(3); // => 1000
exp10(0.5); // => 3.1622776601683795
```

## See Also

[`log10`](../../../arithmetic/arith-dispatch/a-l/log10.md) reverses a base-ten exponential for positive finite results.
