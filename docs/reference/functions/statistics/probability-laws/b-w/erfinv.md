# erfinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/erfinv-erfcx-dawson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/erfinv-erfcx-dawson.ts)

**Surfaces:** functions export

**Usage**

```ts
erfinv(y: number): number
```

**See Also:** [`dawson`](dawson.md) · [`erfcinv`](erfcinv.md) · [`erfcx`](erfcx.md)
<!-- END GENERATED -->

Inverse error function: `erfinv(y)` returns the `x` with `erf(x) = y`.

## Details

- The argument is restricted to `[-1, 1]`; any other input, and `NaN`, return `NaN`.
- `erfinv(0) = 0`, and `erfinv(1) = Infinity`, `erfinv(-1) = -Infinity`.
- For `|y| > 1/2` the iteration runs on the complementary branch `erfc(x)` near 1, which avoids the loss of significant digits of a direct inversion; below it Newton-refines `erf(x) - y` seeded from the normal quantile.
- A number argument returns a number.

## Examples

### Basic Examples

```ts
erf(erfinv(0.3)); // => 0.3
erfinv(0); // => 0
erfinv(0.5); // => 0.4769362762044699
```

### Special Values

```ts
erfinv(1); // => Infinity
erfinv(-1); // => -Infinity
erfinv(1.1); // => NaN
```

## See Also

[`erfcinv`](erfcinv.md) inverts the companion function; [`normalQuantile`](../../distribution-functions/n-q/normalQuantile.md) gives the related quantile of the normal law.
