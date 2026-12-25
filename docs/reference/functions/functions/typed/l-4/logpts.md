# logpts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
logpts(start: number, stop: number, n = 50): number[]
```

**See Also:** [`arange`](../a-1/arange.md) · [`freqspace`](../f-1/freqspace.md) · [`geomspace`](../g/geomspace.md) · [`linspace`](../l-3/linspace.md) · [`logspace`](logspace.md)
<!-- END GENERATED -->

`n` logarithmically spaced points between positive bounds, inclusive (PTC Mathcad [`logpts`](logpts.md)).

## Details

- `start`, `stop` — Strictly positive bounds.
- `n` — Point count.

## Examples

### Basic Examples

```ts
logpts(1, 10, 3); // => [1, 3.1622776601683795, 10]
```

## See Also

[[`geomspace`](../g/geomspace.md)](../g/geomspace.md) is the NumPy spelling of the same idea.
