# cfirpm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
cfirpm(n: number, f: RealVec, a: readonly CfirpmAmpEntry[] | ((freqs: number[]) => readonly CfirpmAmpEntry[]), w?: RealVec, sym?: CfirpmSymmetry): number[] | Complex[]
```

**See Also:** [`fir1`](../f-2/fir1.md) · [`fir2`](../f-2/fir2.md) · [`fircls`](../f-2/fircls.md) · [`fircls1`](../f-2/fircls1.md) · [`firpm`](../f-2/firpm.md) · [`firpmord`](../f-2/firpmord.md) · [`firtype`](../f-2/firtype.md) · [`firwin2`](../f-2/firwin2.md)
<!-- END GENERATED -->

Complex and nonlinear-phase equiripple FIR design.

## Details

- `cfirpm(n, f, a, w?, sym?)` solves the minimax fit `min max W |H - D|` by Lawson's reweighted Chebyshev iteration, matching MATLAB `cfirpm`.
- For a symmetric or antisymmetric real response (`sym: 'even' | 'odd'` on `[0, 1]`) it delegates to the exact Parks-McClellan of `firpm`; asymmetric real (`'real'`) or complex (`'none'`) responses run on `[-1, 1]`.

## Examples

### Basic Examples

```ts
cfirpm(10, [0, 0.4, 0.6, 1], [1, 1, 0, 0]).length; // => 11
```

## See Also

[`firpm`](../f-2/firpm.md) is the real linear-phase algorithm.
