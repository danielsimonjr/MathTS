# firlp2lp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/ceqrip-ifir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/ceqrip-ifir.ts)

**Surfaces:** functions export

**Usage**

```ts
firlp2lp(b: SignalInput): number[]
```

**See Also:** [`firceqrip`](firceqrip.md) · [`firlp2hp`](firlp2hp.md) · [`ifir`](../i-1/ifir.md)
<!-- END GENERATED -->

Wide-band lowpass of a narrow one.

## Details

- `firlp2lp(b)` builds the lowpass whose amplitude is `1 - A(1 - f)` of the given lowpass, so a narrow passband becomes a wide one and the ripples change places (MATLAB `firlp2lp`).

## Examples

### Basic Examples

```ts
firlp2lp([1, 2, 1]).length; // => 3
```

## See Also

[`firlp2hp`](../f-2/firlp2hp.md) is the highpass form.
