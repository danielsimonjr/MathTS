# symLinsolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/equation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/equation-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
symLinsolve(A: ReadonlyArray<ReadonlyArray<string | number>>, b: ReadonlyArray<string | number>): SymbolicLinearSolution
```

**See Also:** [`equationsToMatrix`](../e/equationsToMatrix.md) · [`findDecoupledBlocks`](../f-2/findDecoupledBlocks.md) · [`finverse`](../f-2/finverse.md) · [`isolate`](../i-2/isolate.md) · [`poles`](../p-q/poles.md)
<!-- END GENERATED -->

Exact solutions of a symbolic linear system.

## Details

- `symLinsolve(A, b, params?)` solves `A*x = b` exactly over the rational functions of the parameter symbols and returns `{ x, parameters }`: one solution (or `null`) per unknown, with the free parameters listed.

## Examples

### Basic Examples

```ts
symLinsolve(
  [
    [1, 1],
    [1, -1],
  ],
  [1, 1]
).x; // => ['1', '0']
```

### See Also

`[equationsToMatrix](../e/equationsToMatrix.md)`, `[Solve](../s-1/Solve.md)`, `[symInv](symInv.md)`
