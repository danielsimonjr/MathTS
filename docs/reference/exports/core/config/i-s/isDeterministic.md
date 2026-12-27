# isDeterministic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/config/deterministic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/config/deterministic.ts)

**Surfaces:** package root

**Usage**

```ts
isDeterministic(): boolean
```

**See Also:** [`setDeterministic`](setDeterministic.md)
<!-- END GENERATED -->

Whether deterministic mode is on.

## Details

- Deterministic mode routes every implicit numeric choice to the JavaScript path, so results match across runs on the same engine and `@danielsimonjr/mathts-core` version.
- The switch is module-global: every thread or worker that loads the core module holds its own copy, and the value starts as `false`.
- Named entry points such as `gpuMatmul` and the direct `wasmBackend` calls are not gated; only implicit routing is.
- The guarantee is bit-level identity within one engine and version, never across engines.

## Examples

### Basic Examples

```ts
isDeterministic(); // => false
```

### Turning It On and Off

```ts
const previous = isDeterministic();
setDeterministic(true);
isDeterministic(); // => true
setDeterministic(previous);
isDeterministic() === previous; // => true
```

## See Also

[`setDeterministic`](setDeterministic.md) switches the mode; the [function reference](../../../../functions.md) lists the other configuration entry points.
