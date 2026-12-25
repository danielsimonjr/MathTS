# geomspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
geomspace(start: number, stop: number, num = 50, options?: GeomspaceOptions): number[]
```

**See Also:** [`arange`](../a-1/arange.md) · [`freqspace`](../f-1/freqspace.md) · [`linspace`](../l-3/linspace.md) · [`logpts`](../l-4/logpts.md) · [`logspace`](../l-4/logspace.md)
<!-- END GENERATED -->

Numbers spaced evenly on a geometric progression from `start` to `stop` (`numpy.geomspace`).

## Details

- `start`, `stop` — Endpoints; both positive or both negative. Zero or mixed-sign endpoints throw `RangeError`.
- [`num`](../n-2/num.md) — Sample count (default 50).

## Examples

### Basic Examples

```ts
geomspace(1, 8, 4); // => [1, 2, 4, 8]
```

## See Also

[[`logspace`](../l-4/logspace.md)](../l-4/logspace.md) spaces exponents, [[`logpts`](../l-4/logpts.md)](../l-4/logpts.md) is the Mathcad form.
