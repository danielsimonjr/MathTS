# fircband

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/firgr.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/firgr.ts)

**Surfaces:** functions export

**Usage**

```ts
fircband(n: number, f: SignalInput, a: SignalInput, w: SignalInput, c: readonly ('w' | 'c')[]): EquirippleFir
```

**See Also:** [`firgr`](firgr.md)
<!-- END GENERATED -->

Equiripple FIR with fixed-band constraints.

## Details

- `fircband(n, f, a, w, c)` designs the order-`n` equiripple filter; the character `c[i]` fixes the ripple of band `i` (`'w'` weighs it, `'c'` holds it fixed), matching MATLAB `fircband`.
- The result is `{ h, order, ripples }`.

## Examples

### Basic Examples

```ts
fircband(10, [0, 0.4, 0.6, 1], [0, 1, 0, 1], [1, 10], ['w', 'c']).h.length; // => 11
```

## See Also

[`firgr`](../f-2/firgr.md) generalizes the exchange further.
