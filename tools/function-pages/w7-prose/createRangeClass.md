Build the Range class through the factory pattern.

## Details

- `createRangeClass(scope)` returns the `Range` class — the same constructor `Range` at the package root holds; `Range` is `createRangeClass({})`, with the scope injected.
- `new Range(start, end, step?)` holds an inclusive start, an exclusive end and a step, and its methods are `toArray`, `forEach`, `map` and the rest of the mathjs Range surface.
- Endpoints and step may be given as `number`, `bigint` or `BigNumber`, but they demote to numbers: a Range only holds numbers, because Matrix objects are only indexed with numbers.
- A constructor call without `new` throws.

## Options

- None.

## Examples

### Basic Examples

```ts
const R = createRangeClass({});
new R(2, 5).toArray(); // => [2, 3, 4]
```

### Backwards Ranges

```ts
const R = createRangeClass({});
new R(2, -3, -1).toArray(); // => [2, 1, 0, -1, -2]
```

## See Also

`Range` at the package root is the ready instance, and [`factory`](../../factory-substrate/c-r/factory.md) is the creator this call goes through.
