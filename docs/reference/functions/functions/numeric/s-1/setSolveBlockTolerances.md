# setSolveBlockTolerances

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/solve-block-tolerances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/solve-block-tolerances.ts)

**Surfaces:** functions export

**Usage**

```ts
setSolveBlockTolerances(tolerances?: Partial<SolveBlockTolerances>): SolveBlockTolerances
```

**See Also:** [`getSolveBlockTolerances`](../g-h/getSolveBlockTolerances.md)
<!-- END GENERATED -->

Set the solve-block tolerances.

## Details

- `setSolveBlockTolerances(tolerances?)` writes the `{ TOL, CTOL }` pair every later `solveBlock`, `find` and `minerr` call uses when it passes none of its own; an omitted tolerance keeps its value, and no argument resets both to `1e-8`.
- Both values must be positive and finite; a failed check throws.

## Examples

### Basic Examples

Loosen the equation tolerance:

```ts
setSolveBlockTolerances({ TOL: 1e-6 });
getSolveBlockTolerances(); // => { TOL: 0.000001, CTOL: 1e-8 }
```

Reset:

```ts
setSolveBlockTolerances();
getSolveBlockTolerances().TOL; // => 1e-8
```

## See Also

[`getSolveBlockTolerances`](../g-h/getSolveBlockTolerances.md) reads what this writes.
