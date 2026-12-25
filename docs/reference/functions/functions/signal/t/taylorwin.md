# taylorwin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
taylorwin(n: number, nbar: number = 4, sll: number = -30, opts?: WindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Taylor window (MATLAB conventions).

## Details

- `taylorwin(n, nbar?, sll?, opts?)` is the MATLAB `taylorwin(L, nbar, sll)`: `sll` is a non-positive dB level (default `-30`) and the coefficients stay unnormalized.
- It computes `taylorWindow` with `norm: false` and the negated `sll`.

## Examples

### Basic Examples

```ts
taylorwin(5).length; // => 5
```

## See Also

[`taylorWindow`](taylorWindow.md) is the SciPy form of the same window.
