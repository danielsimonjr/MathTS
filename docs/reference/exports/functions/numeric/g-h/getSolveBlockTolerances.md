# getSolveBlockTolerances

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/solve-block-tolerances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/solve-block-tolerances.ts)

**Surfaces:** functions export

**Usage**

```ts
getSolveBlockTolerances(): SolveBlockTolerances
```

**See Also:** [`setSolveBlockTolerances`](../s-1/setSolveBlockTolerances.md)
<!-- END GENERATED -->

Tolerances in effect for `solveBlock`, `find` and `minerr`.

## Details

- `getSolveBlockTolerances()` returns the current `{ TOL, CTOL }` — both default `1e-8` until [`setSolveBlockTolerances`](../s-1/setSolveBlockTolerances.md) changes them.
- The values apply to every later call of those three solvers that passes none of its own.

## Examples

### Basic Examples

```ts
getSolveBlockTolerances(); // => { TOL: 1e-8, CTOL: 1e-8 }
```

## See Also

[`setSolveBlockTolerances`](../s-1/setSolveBlockTolerances.md) writes them.
