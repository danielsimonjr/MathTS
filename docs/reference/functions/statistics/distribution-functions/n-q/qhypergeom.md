# qhypergeom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/mathcad-hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/mathcad-hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
qhypergeom(p: number, a: number, b: number, n: number): number
qhypergeom(p: readonly number[], a: number, b: number, n: number): number[]
```

**See Also:** [`dhypergeom`](../c-e/dhypergeom.md) · [`phypergeom`](phypergeom.md) · [`rhypergeom`](../r-w/rhypergeom.md)
<!-- END GENERATED -->

Smallest number of successes `m` with `phypergeom(m, a, b, n) >= p` (`qhypergeom` parity).

## Details

- Mathcad argument order `(p, a, b, n)`; `p` also accepts an array.
- A probability outside `[0, 1]` throws.

## Examples

### Basic Examples

```ts
qhypergeom(1, 5, 3, 4); // => 4
```

## See Also

[`phypergeom`](../n-q/phypergeom.md).
