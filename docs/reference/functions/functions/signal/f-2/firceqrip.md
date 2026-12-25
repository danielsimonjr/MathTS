# firceqrip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/ceqrip-ifir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/ceqrip-ifir.ts)

**Surfaces:** functions export

**Usage**

```ts
firceqrip(n: number, fo: number, del: SignalInput, opts?: FirceqripOptions): number[]
```

**See Also:** [`firlp2hp`](firlp2hp.md) · [`firlp2lp`](firlp2lp.md) · [`ifir`](../i-1/ifir.md)
<!-- END GENERATED -->

Constrained equiripple lowpass FIR.

## Details

- `firceqrip(n, fo, del, opts?)` designs the order-`n` lowpass at the edge `fo` with the passband and stopband ripples `del = [dp, ds]`, so the transition width follows from the order (MATLAB `firceqrip`).
- Options: `edge` (`'passband'` default or `'stopband'`), `slope`, `invsinc`, `high` and `minphase`.

## Examples

### Basic Examples

```ts
firceqrip(10, 0.4, [0.05, 0.05]).length; // => 11
```

## See Also

[`firwinBandpass`](../f-2/firwinBandpass.md) is the windowed-sinc form.
