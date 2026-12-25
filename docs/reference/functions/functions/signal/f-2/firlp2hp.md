# firlp2hp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/ceqrip-ifir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/ceqrip-ifir.ts)

**Surfaces:** functions export

**Usage**

```ts
firlp2hp(b: SignalInput, type: 'narrow' | 'wide' = 'narrow'): number[]
```

**See Also:** [`firceqrip`](firceqrip.md) · [`firlp2lp`](firlp2lp.md) · [`ifir`](../i-1/ifir.md)
<!-- END GENERATED -->

Highpass of a lowpass FIR response.

## Details

- `firlp2hp(b, type?)` turns the lowpass with amplitude `A(f)` into the highpass: `'narrow'` (default) mirrors `A(1 - f)`, and `'wide'` composes it with `(-1)^n` at each tap (MATLAB `firlp2hp`).

## Examples

### Basic Examples

```ts
firlp2hp([1, 2, 1], 'wide').length; // => 3
```

## See Also

[`firlp2lp`](../f-2/firlp2lp.md) swaps narrow and wide passbands.
