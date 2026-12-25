# firwin2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-2d-minimum-phase.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-2d-minimum-phase.ts)

**Surfaces:** functions export

**Usage**

```ts
firwin2d(hsize: readonly [number, number], window: readonly [FirWindowSpec, FirWindowSpec] | FirWindowSpec, opts: Firwin2dOptions): number[][]
```

**See Also:** [`minimumPhase`](../m-1/minimumPhase.md)
<!-- END GENERATED -->

2-D FIR design by the window method.

## Details

- `firwin2d(hsize, window, opts)` designs the `rows x columns` filter: the outer product of two 1-D `firwin` designs by default, or a circular window for a radial cutoff (SciPy `firwin_2d`).
- `opts` requires `fc` and carries `fs`, `circular`, `passZero` and `scale`.

## Examples

### Basic Examples

```ts
firwin2d([3, 3], ['hamming', 'hamming'], { fc: 0.4 }).length; // => 3
```

## See Also

[`firwin`](../f-2/firwin.md) is the 1-D designer it composes.
