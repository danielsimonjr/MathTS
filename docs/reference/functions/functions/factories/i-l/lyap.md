# lyap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-18.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-18.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lyap(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
lyap(...args: unknown[]): unknown
```

<!-- END GENERATED -->

Solution `X` of the continuous Lyapunov equation `A·X + X·A' + Q = 0`.

## Details

- `lyap(A, Q)` takes a square `A` and a symmetric positive definite `Q` and returns `X` in the storage of the input.
- The solver treats the equation as one linear system of `n²` unknowns, so the cost grows with the square of the dimension of `A`.

## Examples

### Basic Examples

```ts
lyap(
  [
    [1, 0],
    [0, 1],
  ],
  [
    [1, 0],
    [0, 1],
  ]
).toArray();
```

With `A = I` the equation `2x = -q` solves directly:

```ts
lyap(
  [
    [1, 0],
    [0, 1],
  ],
  [
    [1, 0],
    [0, 1],
  ]
)
  .toArray()
  .map((r) => r[0]); // => [-0.5,-0.5]
```

## See Also

[`sylvester`](../s-t/sylvester.md) is the generalized equation this form is a special case of, and [`eigs`](../d-h/eigs.md) checks the stability condition on `A`.
