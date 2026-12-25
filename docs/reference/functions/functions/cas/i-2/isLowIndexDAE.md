# isLowIndexDAE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/index-reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/index-reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
isLowIndexDAE(equations: string | readonly string[], variables: string | readonly string[], options: DaeOptions = {}): boolean
```

**See Also:** [`daeIncidenceMatrix`](../d-1/daeIncidenceMatrix.md) · [`reduceDAEIndex`](../r/reduceDAEIndex.md) · [`reduceDAEToODE`](../r/reduceDAEToODE.md)
<!-- END GENERATED -->

Whether a DAE already has index 1.

## Details

- `isLowIndexDAE(equations, variables, options?)` decides whether the semilinear DAE needs no index reduction, through the incidence matrix.

## Examples

### Basic Examples

```ts
isLowIndexDAE(['x1 - sin(x2) = 0', "x2' = u"], ['x1', 'x2']); // => true
```

### See Also

`[reduceDAEIndex](../r/reduceDAEIndex.md)`, `[daeIncidenceMatrix](../d-1/daeIncidenceMatrix.md)`, `[daeFunction](../d-1/daeFunction.md)`
