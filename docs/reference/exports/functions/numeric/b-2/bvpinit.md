# bvpinit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/bvp-collocation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/bvp-collocation.ts)

**Surfaces:** functions export

**Usage**

```ts
bvpinit(x: readonly number[], yinit: number | readonly number[] | ((xi: number) => number[] | number), parameters?: readonly number[]): BvpInitGuess
```

**See Also:** [`bvalfit`](bvalfit.md) · [`bvp4c`](bvp4c.md) · [`bvp5c`](bvp5c.md) · [`bvpxtend`](bvpxtend.md)
<!-- END GENERATED -->

Initial mesh and guess builder for the BVP solvers (MATLAB `bvpinit`).

## Details

- `bvpinit(x, yinit)` builds the `BvpInitGuess` `{ x, y }` that [`bvp4c`](bvp4c.md) and [`bvp5c`](bvp5c.md) take as a starting point: `x` is a strictly monotonic mesh, and `y` holds one state vector per node.
- `yinit` is a constant state vector shared by every node, a scalar for a 1-D state, or a function `(x) => state vector`; a vector `yinit` is one state, not one value per node.
- `bvpinit(x, yinit, parameters)` carries an initial guess vector for the unknown parameters the BC residual receives; `parameters` must be an array of finite numbers.

## Examples

### Basic Examples

A constant guess on five mesh nodes:

```ts
const init = bvpinit([0, 0.5, 1, 1.5, 2], [0, 1]);
init.y[0]; // => [0, 1]
init.y[4]; // => [0, 1]
```

A positional guess function varies the state along the mesh:

```ts
bvpinit([0, 0.5, 1, 1.5, 2], (x) => [x, 1]).y[2]; // => [1, 1]
```

Unknown parameters ride on the guess:

```ts
bvpinit([0, 0.5, 1, 1.5, 2], [0, 1], [0.5]).parameters; // => [0.5]
```

## See Also

[`bvp4c`](bvp4c.md) and [`bvp5c`](bvp5c.md) consume the guess, and [`bvpxtend`](bvpxtend.md) extends or truncates an existing one for a continuation run.
