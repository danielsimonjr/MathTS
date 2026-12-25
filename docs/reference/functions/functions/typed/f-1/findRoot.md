# findRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/root-finding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/root-finding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
findRoot(f: (x: f64) => f64, a: f64, b: f64, opts?: FindRootOptions): f64
findRoot(f: (x: UnitInstance) => NumericOrUnit, a: UnitInstance, b: UnitInstance, opts?: FindRootOptions): UnitInstance
findRoot(f: (x: f64) => UnitInstance, a: f64, b: f64, opts?: FindRootOptions): f64
findRoot(f: (x: NumericOrUnit) => NumericOrUnit, a: NumericOrUnit, b: NumericOrUnit, opts?: FindRootOptions): NumericOrUnit
findRoot(f: (x: never) => unknown, a: NumericOrUnit, b: NumericOrUnit, opts?: FindRootOptions): NumericOrUnit
```

**See Also:** [`linsolve`](../l-3/linsolve.md)
<!-- END GENERATED -->

Root of a function within a bracket, by Brent-style bracketing with residual and width tolerances.

## Details

- `f` — Function of one argument.
- `a`, `b` — Bracket with a sign change.
- `options` — `{ tol, xTol, method }`; `tol` bounds the residual (default 1e-12), and `xTol` the bracket width.

## Examples

### Basic Examples

```ts
findRoot((x) => x * x - 2, 1, 2); // => 1.4142135623730951
```

## See Also

[`realRoots`](../r-1/realRoots.md) handles polynomials, [[`linsolve`](../l-3/linsolve.md)](../l-3/linsolve.md) solves linear systems.
