# sos2ctf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/ctf.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/ctf.ts)

**Surfaces:** functions export

**Usage**

```ts
sos2ctf(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, g?: CtfScale): CtfSections
```

**See Also:** [`cascade`](../c-1/cascade.md) · [`ctf`](../c-2/ctf.md) · [`ctf2zp`](../c-2/ctf2zp.md) · [`ctffilt`](../c-3/ctffilt.md) · [`zp2ctf`](../z/zp2ctf.md)
<!-- END GENERATED -->

Second-order sections to cascaded transfer function.

## Details

- `sos2ctf(sos, g?)` splits the SOS matrix into the per-section `B` and `A` rows (MATLAB `sos2ctf`).

## Examples

### Basic Examples

```ts
sos2ctf([[1, 2, 1, 1, -0.5, 0.25]]); // => { B: [[1, 2, 1]], A: [[1, -0.5, 0.25]] }
```

## See Also

[`ctffilt`](../c-3/ctffilt.md) filters with those rows.
