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
