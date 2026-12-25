# poles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/equation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/equation-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
poles(expr: string, variable: string, interval?: readonly [number, number]): PoleResult
```

**See Also:** [`equationsToMatrix`](../e/equationsToMatrix.md) · [`findDecoupledBlocks`](../f-2/findDecoupledBlocks.md) · [`finverse`](../f-2/finverse.md) · [`isolate`](../i-2/isolate.md) · [`symLinsolve`](../s-2/symLinsolve.md)
<!-- END GENERATED -->

The poles of a rational function.

## Details

- `poles(expr, variable)` returns `{ poles, orders, residues }` of the rational function, with exact texts for the locations, the orders, and the residues.

## Examples

### Basic Examples

```ts
poles('1/((z + 1)^2)', 'z'); // => { poles: ['-1'], orders: [2], residues: ['0'] }
```

## See Also

[`functionPoles`](../f-3/functionPoles.md), [`ResidueSum`](../r/ResidueSum.md), [`finverse`](../f-2/finverse.md).
