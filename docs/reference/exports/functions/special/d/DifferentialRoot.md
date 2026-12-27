# DifferentialRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/holonomic-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/holonomic-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
DifferentialRoot(spec: DifferentialRootSpec): DifferentialRootObject
DifferentialRoot(spec: DifferentialRootSpec, x: number): number
DifferentialRoot(spec: DifferentialRootSpec, x?: number): DifferentialRootObject | number
```

**See Also:** [`DifferenceRoot`](DifferenceRoot.md) · [`Root`](../q-r/Root.md)
<!-- END GENERATED -->

Holonomic linear-ODE function object and evaluator.

## Details

- `DifferentialRoot(spec)` builds the function object from a `DifferentialRootSpec` (the coefficients of `y^(j)` and optional forcing); `DifferentialRoot(spec, x)` evaluates it at `x`.

## Examples

### Basic Examples

```ts
DifferentialRoot({ coeffs: [0, 1, 1], initial: [1, 0] }, 1); // => 1
```

## See Also

[`Root`](../q-r/Root.md), [`DifferenceRoot`](DifferenceRoot.md).
