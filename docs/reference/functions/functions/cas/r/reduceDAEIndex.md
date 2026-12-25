# reduceDAEIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/index-reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/index-reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
reduceDAEIndex(equations: string | readonly string[], variables: string | readonly string[], options: DaeOptions = {}): ReducedIndexSystem
```

**See Also:** [`daeIncidenceMatrix`](../d-1/daeIncidenceMatrix.md) · [`isLowIndexDAE`](../i-2/isLowIndexDAE.md) · [`reduceDAEToODE`](reduceDAEToODE.md)
<!-- END GENERATED -->

Lower the index of a DAE.

## Details

- `reduceDAEIndex(equations, variables, options?)` rewrites the DAE system to the lowest index the structural method finds and reports the result and the `index` reached.

## Examples

### Basic Examples

```ts
reduceDAEIndex(['x1 - sin(x2) = 0', "x2' = u"], ['x1', 'x2']).index; // => 1
```

### See Also

`[isLowIndexDAE](../i-2/isLowIndexDAE.md)`, `[reduceDAEToODE](reduceDAEToODE.md)`, `[daeIncidenceMatrix](../d-1/daeIncidenceMatrix.md)`
