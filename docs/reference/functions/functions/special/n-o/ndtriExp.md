# ndtriExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
ndtriExp(x: number): number
ndtriExp(x: readonly number[]): number[]
ndtriExp(x: Float64Array): Float64Array
```

**See Also:** [`logExpit`](../l/logExpit.md) · [`multigammaln`](../m-2/multigammaln.md) · [`powm1`](../p/powm1.md) · [`pseudoHuber`](../p/pseudoHuber.md) · [`radian`](../q-r/radian.md) · [`relEntr`](../q-r/relEntr.md) · [`rgamma`](../q-r/rgamma.md)
<!-- END GENERATED -->

Find the standard normal quantile from a log probability.

## Details

- `ndtriExp(y)` solves `ln Φ(x) = y`, where `Φ` is the standard normal cumulative distribution function. It accepts the full range `y ≤ 0`.
- Working in log space preserves tail probabilities even when `exp(y)` rounds to zero or one. The limits at `-Infinity` and `0` are `-Infinity` and `Infinity`, respectively. A positive input gives `NaN`.

## Examples

### Basic Examples

```ts
ndtriExp(-1); // => -0.33747496376420255
ndtriExp(-0.6931471805599453); // => 2.9064941568900345e-17
```

### Applications

Find the upper critical value for a two-sided 95% normal interval.

```ts
ndtriExp(Math.log(0.975)); // => 1.9599639845400534
```

### Possible Issues

Keep an extreme lower-tail probability in logarithmic form.

```ts
Math.exp(-1000); // => 0
ndtriExp(-1000); // => -44.6157477319694
```

## See Also

[`logNdtr`](../../typed/l-4/logNdtr.md) maps a standard normal quantile back to a log probability.
