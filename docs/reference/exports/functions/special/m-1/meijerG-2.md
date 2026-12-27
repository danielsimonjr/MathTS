# meijerG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/meijer-fox.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/meijer-fox.ts)

**Surfaces:** functions export

**Usage**

```ts
meijerG(aPair: MeijerGParamPair, bPair: MeijerGParamPair, z: number): number
meijerG(an: readonly number[], ap: readonly number[], bm: readonly number[], bq: readonly number[], z: number): number
meijerG(a1: MeijerGParamPair | readonly number[], a2: MeijerGParamPair | readonly number[], a3: number | readonly number[], a4?: readonly number[], a5?: number): number
```

**See Also:** [`FoxH`](../f-g/FoxH.md) · [`MeijerG`](MeijerG.md)
<!-- END GENERATED -->

Meijer G-function via Mellin-Barnes contour integration.

## Details

- Two calling conventions: the Mathematica/`mpmath` 3-argument form `meijerG([a_n, a_p], [b_m, b_q], z)` and the MATLAB 5-argument form `meijerG(a_n, a_p, b_m, b_q, z)` (DLMF 16.17-16.19). This page holds the `meijerG` spelling; [`MeijerG`](MeijerG.md) holds the Mathematica alias.
- Divergent parameters, colliding poles or `z <= 0` throw.

## Examples

### Basic Examples

```ts
meijerG([[], []], [[0], []], 2); // => 0.1353352832366128
meijerG([], [], [0], [], 2); // => 0.1353352832366128
```

### Scope

```ts
meijerG([[1, 1], []], [[1], [0]], 2); // => 1.098612288668109
```

## See Also

[`FoxH`](../f-g/FoxH.md), [`MeijerG`](MeijerG.md).
