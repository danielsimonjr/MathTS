# lhsdesign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/sampling-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/sampling-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
lhsdesign(n: number, p: number, opts?: LhsDesignOptions): number[][]
```

**See Also:** [`LogNormal`](LogNormal.md) · [`Normal`](Normal.md) · [`Uniform`](../r-w/Uniform.md) · [`Weibull`](../r-w/Weibull.md) · [`lhsnorm`](lhsnorm.md) · [`montecarlo`](montecarlo.md)
<!-- END GENERATED -->

Latin hypercube sample on the unit cube (MATLAB `lhsdesign`).

## Details

- `lhsdesign(n, p, opts?)` places exactly one point of every column in each of the `n` equal strata of (0, 1); `smooth` ('on' default), `criterion` ('maximin' default, 'correlation' or 'none'), `iterations` and `seed` shape the design.

## Examples

### Basic Examples

```ts
const L = lhsdesign(4, 2, { seed: 3 });
L.length; // => 4
L.every((c) => c.every((v) => v > 0 && v < 1)); // => true
```

## See Also

[`lhsnorm`](lhsnorm.md) decorrelates against a normal law; [`haltonset`](../../matlab-procedures/a-t/haltonset.md) is the deterministic quasi-random set.
