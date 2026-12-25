# hermegauss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermegauss(deg: number): GaussRule
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegrid2d`](hermegrid2d.md)
<!-- END GENERATED -->

Gauss quadrature rule for the weight `exp(-x^2 / 2)` on the real line, as `numpy.polynomial.hermite_e.hermegauss`. The rule is exact for polynomials of degree `2 * deg - 1`. It is `rootsHermite` with the nodes and the weights multiplied by `sqrt(2)`.

## Details

- `deg` — Number of nodes, 1 or more.
- Returns `{ nodes, weights }` with the nodes in ascending order.

## Examples

### Basic Examples

```ts
hermegauss(2); // => {nodes: [-1.0000000000000002, 1.0000000000000002], weights: [1.2533141373155003, 1.2533141373155003]}
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
