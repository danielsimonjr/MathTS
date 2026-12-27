# golden

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
golden(f: (x: number) => number, opts?: GoldenOptions & { fullOutput?: false; }): number
golden(f: (x: number) => number, opts: GoldenOptions & { fullOutput: true; }): { x: number; fval: number; funcCalls: number; }
```

<!-- END GENERATED -->

Pure golden-section minimization of a 1-D function (SciPy `golden`).

## Details

- `golden(f, opts?)` walks the golden-ratio bracket `[xa, xb]` (or a 3-point bracket `opts.brack`) until the interval shrinks to `opts.tol` (default `sqrt(Number.EPSILON)`) or `opts.maxiter` (default `5000`) steps — no derivative, no parabolic fit.
- `fullOutput: true` returns `{ x, fval, funcCalls }`; without a bracket the function self-brackets around the start it is given.

## Examples

### Basic Examples

The parabola bottoms at 2:

```ts
golden((x) => (x - 2) ** 2, { brack: [0, 4] }); // => 2.0000000033384824
```

## See Also

[`fminbnd`](../f-1/fminbnd.md) adds parabolic acceleration, and [`bracketMinimum`](../b-1/bracketMinimum.md) finds the bracket this consumes.
