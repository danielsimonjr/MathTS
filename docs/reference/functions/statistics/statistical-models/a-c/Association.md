# Association

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-and-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-and-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
Association<K, V>(input: Map<K, V> | readonly (readonly [K, V])[]): AssociationObject<K, V>
Association<V>(input?: Record<string, V>): AssociationObject<string, V>
```

**See Also:** [`EditDistance`](../d-e/EditDistance.md) · [`EventSeries`](../d-e/EventSeries.md) · [`FindFormula`](../f/FindFormula.md) · [`Interpolation`](../g-k/Interpolation.md) · [`SequenceCount`](../s/SequenceCount.md) · [`TimeSeries`](../t-x/TimeSeries.md) · [`TimeSeriesForecast`](../t-x/TimeSeriesForecast.md)
<!-- END GENERATED -->

Wolfram-style associative key-value collection.

## Details

- `Association([["a", 1], ...])` (list of key-value pairs or a `Map`) and `Association({x: 1, ...})` (a plain object) build the frozen `AssociationObject`.
- The object exposes `keys()`, `values()`, `get(key)`, `has(key)`, `length` and a lookup by key; insertion order is preserved and duplicate keys keep the first value.

## Examples

### Basic Examples

```ts
const a = Association([
  ['a', 1],
  ['b', 2],
]);
[a.kind, a.get('b')]; // => ['Association', 2]
Association({ x: 1, y: 2 }).keys(); // => ['x', 'y']
```

## See Also

[`TimeSeries`](../t-x/TimeSeries.md) is the time-keyed container of the same family.
