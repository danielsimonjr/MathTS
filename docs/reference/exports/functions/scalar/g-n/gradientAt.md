# gradientAt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/grad-forward.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/grad-forward.ts)

**Surfaces:** functions export

**Usage**

```ts
gradientAt(fn: (x: Dual[]) => Dual, point: readonly number[]): number[]
gradientAt(fn: (x: Dual[]) => Dual, point: VectorMatrix): OutputMatrix
gradientAt(fn: (x: Dual[]) => Dual, point: readonly number[] | VectorMatrix): number[] | OutputMatrix
```

**See Also:** [`derivativeAt`](../a-f/derivativeAt.md) · [`valueAndDerivativeAt`](../t-z/valueAndDerivativeAt.md)
<!-- END GENERATED -->

Gradient of `R^n -> R` at a point by n forward passes with `Dual`s.

## Details

- `fn` receives an array of `Dual`s (one seeded coordinate per call) and must return a scalar `Dual`; the typed arithmetic (`add`, `multiply`, `sin`, ...) propagates the lanes, so the result is exact, not a finite difference.
- A point given as an array returns a plain `number[]` gradient; a point given as a vector or matrix returns the gradient in the same orientation and storage.
- A non-function argument, or a function that does not return a `Dual`, throws `TypeError`.

## Examples

### Basic Examples

```ts
gradientAt((pts) => add(pts[0], pts[1]), [3, 2]); // => [1, 1]
gradientAt((pts) => add(multiply(pts[0], pts[0]), pts[0]), [3, 2]); // => [7, 0]
```

### Applications

Find the sensitivity of a rectangle’s area to its width and height.

```ts
gradientAt(([w, h]) => multiply(w, h), [3, 5]); // => [5, 3]
```

## See Also

[`derivativeAt`](../a-f/derivativeAt.md) for `R -> R`, and [`compileScalarVariableGradient`](../a-f/compileScalarVariableGradient.md) for batch gradients over columns.
