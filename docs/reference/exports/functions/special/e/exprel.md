# exprel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
exprel(x: number): number
exprel(x: number | Float64Array<ArrayBufferLike>): Float64Array
exprel(x: RealUfuncArg): number[]
```

**See Also:** [`boxcox1p`](../b/boxcox1p.md) · [`boxcoxTransform`](../b/boxcoxTransform.md) · [`cosdg`](../c/cosdg.md) · [`cosm1`](../c/cosm1.md) · [`cotdg`](../c/cotdg.md) · [`ellipkm1`](ellipkm1.md) · [`exp10`](exp10.md) · [`factorialk`](../f-g/factorialk.md)
<!-- END GENERATED -->

Relative error exponential `(exp(x) - 1) / x`, evaluated to full accuracy including near zero.

## Details

- Returns exactly `1` at `x = 0` and for `|x| < 1e-16`, where the direct quotient is `0/0`.
- Uses `Math.expm1(x) / x` at moderate `x`. For `x > 700` a split form keeps the value finite up to the true overflow point of `exp(x)/x` near `716.3`, and the result is `Infinity` from there; `Infinity` at `x = Infinity` is returned exactly.
- Accepts a number, a number array or a `Float64Array`.

## Examples

### Basic Examples

```ts
exprel(1); // => 1.718281828459045
exprel(1e-20); // => 1
```

### Possible Issues

```ts
exprel(717); // => Infinity
```

## See Also

[`cosm1`](../c/cosm1.md).
