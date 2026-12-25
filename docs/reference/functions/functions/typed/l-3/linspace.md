# linspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
linspace(start: number, stop: number, num?: number): number[]
linspace(start: number, stop: number, num: number | undefined, options: LinspaceOptions & { readonly retstep: true }): [number[], number]
linspace(start: number, stop: number, num?: number, options?: LinspaceOptions & { readonly retstep?: false }): number[]
linspace(start: number, stop: number, num?: number, options?: LinspaceOptions): number[] | [number[], number]
linspace(start: number, stop: number, num = 50, options?: LinspaceOptions): number[] | [number[], number]
```

**See Also:** [`arange`](../a-1/arange.md) · [`freqspace`](../f-1/freqspace.md) · [`geomspace`](../g/geomspace.md) · [`logpts`](../l-4/logpts.md) · [`logspace`](../l-4/logspace.md)
<!-- END GENERATED -->

[`num`](../n-2/num.md) evenly spaced samples from `start` to `stop` (`numpy.linspace`).

## Details

- `start`, `stop` — Interval endpoints.
- [`num`](../n-2/num.md) — Sample count (default 50).
- `options` — `{ endpoint, retstep }`: `endpoint: false` excludes `stop`; `retstep: true` returns `[samples, step]`.

## Examples

### Basic Examples

```ts
linspace(0, 1, 5); // => [0, 0.25, 0.5, 0.75, 1]
```

## See Also

[[`logspace`](../l-4/logspace.md)](../l-4/logspace.md) and [[`geomspace`](../g/geomspace.md)](../g/geomspace.md) space on log and geometric scales, [[`arange`](../a-1/arange.md)](../a-1/arange.md) steps.
