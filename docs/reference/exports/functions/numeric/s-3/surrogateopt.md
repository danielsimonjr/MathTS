# surrogateopt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/surrogate-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/surrogate-search.ts)

**Surfaces:** functions export

**Usage**

```ts
surrogateopt(fun: (x: number[]) => number | PackedValue, lb: readonly number[], ub: readonly number[], opts: SurrogateoptOptions = {}): SearchResult
```

**See Also:** [`packfcn`](../p/packfcn.md)
<!-- END GENERATED -->

Surrogate optimization of an expensive objective (MATLAB `surrogateopt`).

## Details

- `surrogateopt(fun, lb, ub, opts?)` minimizes in a box by cycles of quasirandom evaluation, a cubic radial-basis surrogate, and incumbent-adjacent or far-away trials; the objective may pack `{ Fval, Ineq }` constraints via `packfcn`, and `opts` carries the linear constraints, integrality `intcon` and the evaluation limit.
- The run normally ends at its evaluation limit — exit flag `0` is the normal end, as in MATLAB; infinite bounds throw.

## Examples

### Basic Examples

A displaced parabola over `[0, 3]`:

```ts
surrogateopt((x) => (x[0] - 1) ** 2, [0], [3], {}).x; // => [0.9999989786229788]
```

## See Also

[`packfcn`](../p/packfcn.md) formats the constrained callback, and [`fminsearch`](../f-2/fminsearch.md) is the local workhorse behind the polish.
