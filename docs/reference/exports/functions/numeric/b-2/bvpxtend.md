# bvpxtend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/bvp-collocation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/bvp-collocation.ts)

**Surfaces:** functions export

**Usage**

```ts
bvpxtend(sol: BvpSolution | BvpInitGuess, xnew: number, extrap: 'constant' | 'linear' | 'solution' | readonly number[] | ((x: number) => number[]) = 'constant', pnew?: readonly number[]): BvpInitGuess
```

**See Also:** [`bvalfit`](bvalfit.md) · [`bvp4c`](bvp4c.md) · [`bvp5c`](bvp5c.md) · [`bvpinit`](bvpinit.md)
<!-- END GENERATED -->

Domain extender of a BVP solution or guess for continuation solves (MATLAB `bvpxtend`).

## Details

- `bvpxtend(sol, xnew)` extends the mesh of a `BvpSolution` or `BvpInitGuess` past either end (or truncates it to end at an interior `xnew`) and returns a new `BvpInitGuess` for [`bvp4c`](bvp4c.md) or [`bvp5c`](bvp5c.md).
- The extrapolation mode: `'constant'` (default) copies the end state, `'linear'` extends with the end slope, `'solution'` evaluates the dense solution interpolant, and a state array or `(x) => state` function substitutes a custom guess; `pnew` replaces the unknown parameter vector.
- An `xnew` equal to an existing endpoint returns the guess unchanged.

## Examples

### Basic Examples

Extend a mesh to `x = 3` with the constant endpoint state:

```ts
const g = bvpxtend(bvpinit([0, 1, 2], [0, 1]), 3);
g.x; // => [0, 1, 2, 3]
g.y[3]; // => [0, 1]
```

### Properties and Relations

Truncation keeps the nodes up to `xnew` plus the endpoint state at it:

```ts
bvpxtend(
  bvp4c(
    (x, y) => [y[1], -y[0]],
    (ya, yb) => [ya[0], yb[1] - 1],
    bvpinit([0, 0.5, 1, 1.5, 2], [0, 1])
  ),
  0.75
).x.at(-1); // => 0.75
```

## See Also

[`bvpinit`](bvpinit.md) builds the first guess this extends, and [`bvp4c`](bvp4c.md)/[`bvp5c`](bvp5c.md) solve the continuation.
