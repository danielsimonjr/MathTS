# solveParameterDimensions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-dimension.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-dimension.ts)

**Surfaces:** functions export

**Usage**

```ts
solveParameterDimensions(node: ScalarNode, dims: Readonly<Record<string, RationalDimension>>, target: RationalDimension, parameters: readonly string[], options?: { readonly dimensionlessOnly?: boolean }): ParameterDimensionResult
```

**See Also:** [`inferScalarDimension`](../g-n/inferScalarDimension.md) · [`unitToRationalDimension`](../t-z/unitToRationalDimension.md)
<!-- END GENERATED -->

Solves unknown parameter dimensions so a scalar tree matches a target dimension.

## Details

- One walk of the tree collects, for each of the seven SI components, the equations the unknown `parameters` must satisfy: both sides of `+`/`-` agree, a transcendental argument and a non-literal exponent are dimensionless, and the root equals `target`.
- The component systems are solved exactly with a rational nullspace, so the returned dimensions carry exact `Fraction` exponents.
- Returns `{ solved }` (one `RationalDimension` per parameter), `{ underdetermined }` (the names not fixed by the equations, or one sitting in an exponent), or `{ inconsistent: true }` (no values satisfy the tree, including a symbol neither in `dims` nor in `parameters`).
- `x + c` with a length `x` solves `c` as a length; `sin(c * t)` with a time `t` solves `c` as one over `t`.

## Examples

### Basic Examples

```ts
const dims = { t: unitToRationalDimension('s') };
const len = unitToRationalDimension('m');
const solved = solveParameterDimensions(
  scalar.op('*', [scalar.symbol('c'), scalar.symbol('t')]),
  dims,
  len,
  ['c']
);
solved.solved.c.toString(); // => '1,0,-1,0,0,0,0'
```

## See Also

[`inferScalarDimension`](../g-n/inferScalarDimension.md) checks a tree with known dimensions, and [`unitToRationalDimension`](../t-z/unitToRationalDimension.md).
