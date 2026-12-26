# optimwarmstart

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/warm-start.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/warm-start.ts)

**Surfaces:** functions export

**Usage**

```ts
optimwarmstart(x0: readonly number[], options: OptimWarmStartOptions = {}): OptimWarmStart
```

<!-- END GENERATED -->

Warm start package for the quadratic solver (MATLAB `optimwarmstart`).

## Details

- `optimwarmstart(x0, options?)` packages the start point (and the kept solver settings) for `quadprog`'s `x0` hot-start form; each run's result carries `warmStart` to feed the next call, so the solver resumes from the previous active set.

## Examples

### Basic Examples

```ts
optimwarmstart([0, 0]); // => { x: [0, 0], options: {} }
```

## See Also

[`quadprog`](../../typed/q/quadprog.md) of the same module consumes the package in its `x0` option.
