# mapparms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/series-domain.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/series-domain.ts)

**Surfaces:** functions export

**Usage**

```ts
mapparms(from: SeriesDomain, to: SeriesDomain): [number, number]
```

**See Also:** [`getdomain`](../g/getdomain.md) · [`mapdomain`](mapdomain.md)
<!-- END GENERATED -->

Affine map parameters `off` and `scl` from one interval to another.

## Details

- `source`, `target` — The two intervals; the map is `scl*x + off`.

## Examples

### Basic Examples

```ts
mapparms([0, 1], [2, 3]); // => [2, 1]
```

## See Also

[[`mapdomain`](mapdomain.md)](mapdomain.md) applies the map.
