# logspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
logspace(start: number, stop: number, num = 50, options?: LogspaceOptions): number[]
```

**See Also:** [`arange`](../a-1/arange.md) · [`freqspace`](../f-1/freqspace.md) · [`geomspace`](../g/geomspace.md) · [`linspace`](../l-3/linspace.md) · [`logpts`](logpts.md)
<!-- END GENERATED -->

Numbers spaced evenly on a log scale from `base**start` to `base**stop` (`numpy.logspace`).

## Details

- `start`, `stop` — Exponents of the endpoints.
- [`num`](../n-2/num.md) — Sample count (default 50); `base` defaults to 10 via the options form.

## Examples

### Basic Examples

```ts
logspace(1, 3, 3); // => [10, 100, 1000]
```

## See Also

[[`linspace`](../l-3/linspace.md)](../l-3/linspace.md) spaces linearly, [[`geomspace`](../g/geomspace.md)](../g/geomspace.md) gives the endpoints directly.
