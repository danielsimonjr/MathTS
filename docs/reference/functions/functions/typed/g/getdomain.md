# getdomain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/series-domain.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/series-domain.ts)

**Surfaces:** functions export

**Usage**

```ts
getdomain(x: RealVectorInput): [number, number]
```

**See Also:** [`mapdomain`](../m-1/mapdomain.md) · [`mapparms`](../m-1/mapparms.md)
<!-- END GENERATED -->

Default domain of a series operation in a family.

## Details

- `x` — Sample points.
- `func` — Function name that defines the family.

## Examples

### Basic Examples

```ts
getdomain([1, 2, 3], 'polyval'); // => [1, 3]
```

## See Also

[[`mapdomain`](../m-1/mapdomain.md)](../m-1/mapdomain.md) maps between two intervals.
