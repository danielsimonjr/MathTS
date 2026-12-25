# firgr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/firgr.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/firgr.ts)

**Surfaces:** functions export

**Usage**

```ts
firgr(n: FirOrder, f: SignalInput, a: SignalInput, w?: SignalInput, opts?: FirgrOptions): EquirippleFir
```

**See Also:** [`fircband`](fircband.md)
<!-- END GENERATED -->

Generalized Remez exchange FIR design.

## Details

- `firgr(n, f, a, w?, opts?)` designs the equiripple filter like `firpm` and, beyond it, finds the smallest order that meets given ripples, forces the amplitude at chosen frequencies, and takes bands of several kinds (MATLAB `firgr`).
- The result is `{ h, order, ripples }`.

## Examples

### Basic Examples

```ts
firgr(10, [0, 0.4, 0.5, 1], [1, 1, 0, 0]).h.length; // => 11
```

## See Also

[`firpm`](../f-2/firpm.md) is the plain exchange, and [`fircband`](../f-2/fircband.md) fixes band ripples.
