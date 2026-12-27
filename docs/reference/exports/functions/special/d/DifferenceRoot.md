# DifferenceRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/holonomic-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/holonomic-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
DifferenceRoot(spec: DifferenceRootSpec): DifferenceRootObject
DifferenceRoot(spec: DifferenceRootSpec, n: number): number
DifferenceRoot(spec: DifferenceRootSpec, n?: number): DifferenceRootObject | number
```

**See Also:** [`DifferentialRoot`](DifferentialRoot.md) · [`Root`](../q-r/Root.md)
<!-- END GENERATED -->

Holonomic linear-recurrence sequence object and evaluator.

## Details

- `DifferenceRoot(spec)` builds the sequence object from a `DifferenceRootSpec` (coefficients plus initial values); `DifferenceRoot(spec, n)` evaluates the sequence at index `n`.

## Examples

### Basic Examples

```ts
DifferenceRoot({ coeffs: [1, 1], initial: [1] }, 5); // => -1
```

## See Also

[`Root`](../q-r/Root.md), [`DifferentialRoot`](DifferentialRoot.md).
