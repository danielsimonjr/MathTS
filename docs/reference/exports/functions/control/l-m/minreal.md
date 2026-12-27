# minreal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
minreal(sys: LtiModelInput, tol: number = MINREAL_TOLERANCE): LtiModel
```

**See Also:** [`balreal`](../a-c/balreal.md) · [`balred`](../a-c/balred.md) · [`ctrbf`](../a-c/ctrbf.md) · [`modred`](modred.md) · [`obsvf`](../n-o/obsvf.md) · [`sminreal`](../s-1/sminreal.md)
<!-- END GENERATED -->

Minimal realization, or pole-zero cancellation.

## Details

- A state-space model loses its uncontrollable and unobservable states through orthogonal staircase transformations.
- A transfer function or zero-pole-gain model loses every zero/pole pair closer than `tol * max(1, |pole|)`.
- The model type is kept, and `tol` defaults to `sqrt(eps)`.
- `(s + 1) / (s^2 + 3s + 2)` cancels to `1 / (s + 2)`.

## Examples

### Basic Examples

```ts
minreal(tf([1, 1], [1, 3, 2])).den; // => [1,2]
```

## See Also

[`sminreal`](../s-1/sminreal.md), [`balred`](../a-c/balred.md), [`modred`](modred.md), [`ctrbf`](../a-c/ctrbf.md).
