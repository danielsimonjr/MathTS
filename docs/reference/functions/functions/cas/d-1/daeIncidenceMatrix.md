# daeIncidenceMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/index-reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/index-reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
daeIncidenceMatrix(equations: string | readonly string[], variables: string | readonly string[], options: DaeOptions = {}): number[][]
```

**See Also:** [`isLowIndexDAE`](../i-2/isLowIndexDAE.md) · [`reduceDAEIndex`](../r/reduceDAEIndex.md) · [`reduceDAEToODE`](../r/reduceDAEToODE.md)
<!-- END GENERATED -->

The incidence matrix of a DAE.

## Details

- `daeIncidenceMatrix(equations, variables)` returns the structural incidence matrix: entry `(i, j)` is 1 when equation `i` holds the derivative or the value of variable `j`, which decides the solvability of the index reduction.

## Examples

### Basic Examples

```ts
daeIncidenceMatrix(['x1 - sin(x2) = 0', "x2' = u"], ['x1', 'x2']); // => [[1, 1], [0, 1]]
```

## See Also

[`reduceDAEIndex`](../r/reduceDAEIndex.md), [`isLowIndexDAE`](../i-2/isLowIndexDAE.md), [`daeFunction`](daeFunction.md).
