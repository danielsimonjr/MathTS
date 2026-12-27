# dhypergeom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/mathcad-hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/mathcad-hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
dhypergeom(m: number, a: number, b: number, n: number): number
dhypergeom(m: readonly number[], a: number, b: number, n: number): number[]
```

**See Also:** [`phypergeom`](../n-q/phypergeom.md) · [`qhypergeom`](../n-q/qhypergeom.md) · [`rhypergeom`](../r-w/rhypergeom.md)
<!-- END GENERATED -->

Hypergeometric probability of `m` successes in a sample of `n` drawn without replacement from `a` successes and `b` failures (`dhypergeom` parity).

## Details

- Mathcad's `(m, a, b, n)` argument order: population `a + b`, successes `a`, sample `n`.
- `m` also accepts an array; an `m` outside the support gives 0 and a NaN argument gives NaN.

## Examples

### Basic Examples

```ts
dhypergeom(3, 7, 13, 12); // => 0.19865841073271417
```

## See Also

[`phypergeom`](../n-q/phypergeom.md) accumulates, [`qhypergeom`](../n-q/qhypergeom.md) inverts.
