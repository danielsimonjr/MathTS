# setDeterministic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/config/deterministic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/config/deterministic.ts)

**Surfaces:** package root

**Usage**

```ts
setDeterministic(on: boolean): void
```

**See Also:** [`isDeterministic`](isDeterministic.md)
<!-- END GENERATED -->

Turn deterministic mode on or off.

## Details

- `setDeterministic(on)` sets the module-global switch that `isDeterministic` reads.
- With `true`, every implicit numeric choice (WASM kernels except the measured bit-identical ones, implicit GPU routing, ComputePool fan-outs and the matrix `BackendManager`) runs the JavaScript path; with `false`, normal routing resumes.
- The switch is per module instance: each thread or worker that loads `@danielsimonjr/mathts-core` holds its own value, and it starts as `false`.
- Named entry points are not gated — `gpuMatmul`, `gpuMatrixBackend`, the direct `wasmBackend` calls and the named `computePool` methods run exactly as the caller named them.

## Examples

### Basic Examples

```ts
const previous = isDeterministic();
setDeterministic(true);
isDeterministic(); // => true

setDeterministic(previous);
isDeterministic() === previous; // => true
```

## See Also

[`isDeterministic`](isDeterministic.md) reports the current value, and the [function reference](../../../../functions.md) lists the other configuration entry points.
