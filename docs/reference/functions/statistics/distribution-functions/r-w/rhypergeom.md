# rhypergeom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/mathcad-hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/mathcad-hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
rhypergeom(m: number, a: number, b: number, n: number, options?: HypergeometricSampleOptions): number[]
```

**See Also:** [`dhypergeom`](../c-e/dhypergeom.md) · [`phypergeom`](../n-q/phypergeom.md) · [`qhypergeom`](../n-q/qhypergeom.md)
<!-- END GENERATED -->

Independent random draws from the hypergeometric law of `a` successes, `b` failures, sample `n` (`rhypergeom` parity).

## Details

- Returns `m` draws from `hypergeometricDist(a + b, a, n)`.
- `{ seed }` makes the draw reproducible; without it the draw is not reproducible.

## Examples

### Basic Examples

```ts
rhypergeom(3, 5, 3, 4, { seed: 42 }); // => [3, 2, 3]
```

## See Also

[`dhypergeom`](../c-e/dhypergeom.md) evaluates the mass law.
